import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BrainCircuit, Clock3, Crown, Gamepad2, Headphones, Plus, Radio, Sparkles, Trophy, Users, Zap, Copy, LogOut, Play, RefreshCw } from 'lucide-react'
import { supabase } from './lib/supabase'

const CATEGORIES = ['Nome', 'Animal', 'Cidade', 'País', 'Fruta', 'Cor', 'Objeto', 'Profissão']
const LETTERS = 'ABCDEFGHIJKLMNOPRST'.split('')
type Answers = Record<string, string>
type Room = { id: string; room_code: string; host_id: string; status: 'waiting' | 'playing' | 'finished'; letter: string | null }
type Player = { id: string; user_id: string; nickname: string; score: number }

function App() {
  const [screen, setScreen] = useState<'home' | 'solo' | 'room'>('home')
  const [letter, setLetter] = useState('M')
  const [answers, setAnswers] = useState<Answers>({})
  const [seconds, setSeconds] = useState(90)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const [nickname, setNickname] = useState('Jogador')
  const [roomCode, setRoomCode] = useState('')
  const [room, setRoom] = useState<Room | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [roundSeconds, setRoundSeconds] = useState(90)

  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return
      if (data.session?.user) { setUserId(data.session.user.id); return }
      const { data: authData, error } = await supabase.auth.signInAnonymously()
      if (error) setNotice('Não foi possível iniciar a sessão anônima. Confira se ela está ativada no Supabase.')
      else if (alive) setUserId(authData.user?.id ?? null)
    })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!running || seconds <= 0) return
    const id = window.setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000)
    return () => window.clearInterval(id)
  }, [running, seconds])

  useEffect(() => {
    if (seconds === 0 && running) { setRunning(false); setFinished(true) }
  }, [seconds, running])

  const score = useMemo(() => Object.values(answers).filter(v => v.trim().length > 0 && v.trim()[0].toUpperCase() === letter).length * 10, [answers, letter])
  const startSolo = () => {
    setLetter(LETTERS[Math.floor(Math.random() * LETTERS.length)])
    setAnswers({}); setSeconds(90); setFinished(false); setRunning(true); setScreen('solo')
  }
  const stopRound = () => { setRunning(false); setFinished(true) }

  const refreshPlayers = async (roomId: string) => {
    if (!supabase) return
    const { data, error } = await supabase.from('nexus_room_players').select('id,user_id,nickname,score').eq('room_id', roomId).order('created_at')
    if (!error && data) setPlayers(data as Player[])
  }

  useEffect(() => {
    if (!supabase || !room?.id) return
    const roomId = room.id
    refreshPlayers(roomId)
    const channel = supabase.channel('nexus-room-' + roomId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'nexus_rooms', filter: 'id=eq.' + roomId }, payload => {
        if (payload.new && 'id' in payload.new) setRoom(payload.new as Room)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'nexus_room_players', filter: 'room_id=eq.' + roomId }, () => refreshPlayers(roomId))
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [room?.id])

  const ensureSession = async () => {
    if (!supabase) throw new Error('Supabase ainda não está configurado nas variáveis do GitHub.')
    const { data } = await supabase.auth.getSession()
    if (data.session?.user) { setUserId(data.session.user.id); return data.session.user.id }
    const { data: authData, error } = await supabase.auth.signInAnonymously()
    if (error || !authData.user) throw new Error('Não foi possível autenticar. Ative Anonymous Sign-Ins no Supabase.')
    setUserId(authData.user.id)
    return authData.user.id
  }

  const makeCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const bytes = crypto.getRandomValues(new Uint8Array(6))
    return Array.from(bytes, b => chars[b % chars.length]).join('')
  }

  const createRoom = async () => {
    setBusy(true); setNotice('')
    try {
      const uid = await ensureSession()
      let created: Room | null = null
      for (let attempt = 0; attempt < 4 && !created; attempt++) {
        const { data, error } = await supabase!.from('nexus_rooms').insert({ room_code: makeCode(), host_id: uid, status: 'waiting' }).select().single()
        if (!error && data) created = data as Room
        else if (error && !error.message.toLowerCase().includes('duplicate')) throw error
      }
      if (!created) throw new Error('Não consegui gerar um código de sala. Tente novamente.')
      const { error: playerError } = await supabase!.from('nexus_room_players').upsert({ room_id: created.id, user_id: uid, nickname: nickname.trim() || 'Jogador' }, { onConflict: 'room_id,user_id' })
      if (playerError) throw playerError
      setRoom(created); setRoomCode(created.room_code); setScreen('room')
      await refreshPlayers(created.id)
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Erro ao criar sala.') }
    finally { setBusy(false) }
  }

  const joinRoom = async () => {
    setBusy(true); setNotice('')
    try {
      const uid = await ensureSession()
      const code = roomCode.trim().toUpperCase()
      if (code.length !== 6) throw new Error('Digite o código de 6 caracteres da sala.')
      const { data, error } = await supabase!.from('nexus_rooms').select('*').eq('room_code', code).maybeSingle()
      if (error) throw error
      if (!data) throw new Error('Sala não encontrada. Confira o código.')
      const found = data as Room
      if (found.status !== 'waiting') throw new Error('Essa partida já começou.')
      const { error: playerError } = await supabase!.from('nexus_room_players').upsert({ room_id: found.id, user_id: uid, nickname: nickname.trim() || 'Jogador' }, { onConflict: 'room_id,user_id' })
      if (playerError) throw playerError
      setRoom(found); setScreen('room'); await refreshPlayers(found.id)
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Erro ao entrar na sala.') }
    finally { setBusy(false) }
  }

  const startMultiplayer = async () => {
    if (!supabase || !room || room.host_id !== userId) return
    setBusy(true); setNotice('')
    const nextLetter = LETTERS[Math.floor(Math.random() * LETTERS.length)]
    const { data, error } = await supabase.from('nexus_rooms').update({ status: 'playing', letter: nextLetter, started_at: new Date().toISOString() }).eq('id', room.id).eq('host_id', userId).select().single()
    if (error) setNotice(error.message)
    else if (data) setRoom(data as Room)
    setBusy(false)
  }

  const leaveRoom = async () => {
    if (supabase && room && userId) await supabase.from('nexus_room_players').delete().eq('room_id', room.id).eq('user_id', userId)
    setRoom(null); setPlayers([]); setScreen('home'); setNotice('')
  }

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(room?.room_code ?? roomCode); setNotice('Código copiado! Envie para seus amigos.') }
    catch { setNotice('Código da sala: ' + (room?.room_code ?? roomCode)) }
  }

  return (
    <main className="app-shell">
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="topbar">
        <button className="brand" onClick={() => { setScreen('home'); setRunning(false) }} aria-label="Voltar ao início">
          <span className="brand-mark"><Zap size={19} fill="currentColor" /></span>
          <span>NEXUS<span className="brand-light">STOP</span><small>THINK FAST. PLAY SMART.</small></span>
        </button>
        <div className="top-actions"><span className="status-dot" /> <span className="online-label">SISTEMA ONLINE</span><button className="avatar">{nickname.slice(0,1).toUpperCase()}</button></div>
      </header>

      {screen === 'home' && <section className="home-content">
        <div className="hero-copy"><div className="eyebrow"><Sparkles size={14}/> A NOVA GERAÇÃO DA DEDONHA</div>
          <h1>Seu raciocínio.<br/><span>Em outro nível.</span></h1>
          <p>Desafie sua mente, encontre as palavras antes do tempo acabar e prove que você pensa mais rápido.</p>
          <div className="hero-actions"><button className="primary-btn" onClick={startSolo}><Zap size={18} fill="currentColor"/> JOGAR AGORA <ArrowRight size={17}/></button><button className="secondary-btn" onClick={() => {setScreen('room');setNotice('')}}><Users size={18}/> MULTIPLAYER</button></div>
          <div className="hero-foot"><span><span className="tiny-dot"/> PARTIDAS RÁPIDAS</span><span><Radio size={13}/> MULTIPLAYER ONLINE</span></div>
        </div>
        <div className="core-visual"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/><div className="core-glow"/><div className="core"><span>N</span><small>NS // 001</small></div><div className="float-tag tag-top"><BrainCircuit size={15}/> MENTE ATIVA</div><div className="float-tag tag-bottom"><Zap size={14}/> DESAFIO INICIADO</div></div>
        <div className="section-heading"><div><span className="eyebrow">ESCOLHA SUA EXPERIÊNCIA</span><h2>Modos de jogo</h2></div><span className="section-count">01 — 03</span></div>
        <div className="mode-grid">
          <button className="mode-card featured" onClick={startSolo}><span className="mode-icon"><BrainCircuit/></span><span className="mode-tag">DISPONÍVEL</span><h3>Individual</h3><p>Treine seu raciocínio e supere seu próprio recorde.</p><span className="mode-link">JOGAR SOLO <ArrowRight size={15}/></span></button>
          <button className="mode-card" onClick={() => {setScreen('room');setNotice('')}}><span className="mode-icon purple"><Users/></span><span className="mode-tag">ONLINE</span><h3>Multiplayer</h3><p>Crie uma sala e desafie seus amigos online.</p><span className="mode-link">ACESSAR SALAS <ArrowRight size={15}/></span></button>
          <div className="mode-card locked"><span className="mode-icon blue"><Trophy/></span><span className="mode-tag soon">EM DESENVOLVIMENTO</span><h3>Competitivo</h3><p>Suba no ranking e conquiste seu lugar.</p><span className="mode-link">EM BREVE <ArrowRight size={15}/></span></div>
        </div>
        <div className="stats-strip"><div><Gamepad2/><span><b>02</b><small>MODOS DE JOGO</small></span></div><div><Clock3/><span><b>90s</b><small>TEMPO POR RODADA</small></span></div><div><Crown/><span><b>∞</b><small>POSSIBILIDADES</small></span></div><div><Headphones/><span><b>100%</b><small>FOCO NA DIVERSÃO</small></span></div></div>
      </section>}

      {screen === 'solo' && <section className="game-screen">
        <div className="game-head"><button className="back-btn" onClick={() => { setScreen('home'); setRunning(false) }}><ArrowLeft size={17}/> VOLTAR</button><span className="round-label">MODO INDIVIDUAL <i/> RODADA 01</span><div className="score-pill"><Trophy size={15}/> {score} PTS</div></div>
        <div className="round-banner"><div><span className="eyebrow">SUA LETRA É</span><div className="letter">{letter}</div><p>Preencha as categorias com palavras que começam com <b>{letter}</b>.</p></div><div className={seconds <= 15 ? 'timer urgent' : 'timer'}><Clock3 size={19}/><strong>00:{String(seconds).padStart(2,'0')}</strong><small>TEMPO RESTANTE</small></div></div>
        <div className="answers-grid">{CATEGORIES.map((cat, i) => <label className="answer-field" key={cat}><span><i>{String(i+1).padStart(2,'0')}</i>{cat}</span><input disabled={!running || finished} value={answers[cat] || ''} onChange={e => setAnswers(a => ({...a, [cat]: e.target.value}))} placeholder={`Digite ${cat.toLowerCase()}...`} /></label>)}</div>
        <div className="game-footer"><span>{Object.values(answers).filter(v => v.trim()).length} / {CATEGORIES.length} RESPOSTAS PREENCHIDAS</span>{!finished ? <button className="primary-btn" onClick={stopRound}>STOP! <Zap size={16}/></button> : <button className="primary-btn" onClick={startSolo}>NOVA RODADA <ArrowRight size={16}/></button>}</div>
        {finished && <div className="result-panel"><Trophy/><div><b>Rodada finalizada!</b><span>Você marcou {score} pontos. Confira suas respostas antes de iniciar outra rodada.</span></div></div>}
      </section>}

      {screen === 'room' && <section className="room-screen">
        <button className="back-btn" onClick={leaveRoom}><ArrowLeft size={17}/> {room ? 'SAIR DA SALA' : 'VOLTAR AO MENU'}</button>
        {!room ? <div className="room-card">
          <div className="room-symbol"><Users size={27}/></div><span className="eyebrow">NEXUS NETWORK</span><h1>Jogue com seus amigos.</h1>
          <p>Crie uma sala privada ou entre usando o código compartilhado pelo anfitrião.</p>
          <label className="input-label">SEU NOME<input value={nickname} onChange={e => setNickname(e.target.value)} maxLength={18}/></label>
          <button className="primary-btn wide" onClick={createRoom} disabled={busy || !supabase}><Plus size={17}/> {busy ? 'CONECTANDO...' : 'CRIAR NOVA SALA'}</button>
          <div className="join-divider"><span/> OU ENTRE EM UMA SALA <span/></div>
          <div className="join-row"><input value={roomCode} onChange={e => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))} maxLength={6} placeholder="CÓDIGO DA SALA"/><button className="secondary-btn" onClick={joinRoom} disabled={busy || !supabase}>ENTRAR <ArrowRight size={16}/></button></div>
          {!supabase && <div className="notice">Conexão Supabase não configurada. Confira os Secrets VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no GitHub.</div>}
          {notice && <div className="notice">{notice}</div>}
        </div> : <div className="room-card lobby-card">
          <div className="lobby-top"><div><span className="eyebrow">SALA PRIVADA</span><h1>{room.status === 'waiting' ? 'Aguardando jogadores' : 'Partida iniciada!'}</h1></div><span className="live-pill"><i/> AO VIVO</span></div>
          <p>Compartilhe o código abaixo para seus amigos entrarem na partida.</p>
          <div className="room-code-display"><strong>{room.room_code}</strong><button className="secondary-btn" onClick={copyCode}><Copy size={15}/> COPIAR</button></div>
          <div className="players-heading"><span>JOGADORES NA SALA</span><b>{players.length}</b></div>
          <div className="players-list">{players.map((player, index) => <div className="player-row" key={player.id}><span className="player-avatar">{player.nickname.slice(0,1).toUpperCase()}</span><span className="player-name">{player.nickname}{player.user_id === room.host_id && <small>ANFITRIÃO</small>}</span>{player.user_id === room.host_id ? <Crown size={16} className="host-crown"/> : <span className="player-ready">CONECTADO</span>}</div>)}</div>
          {room.status === 'waiting' ? <>{room.host_id === userId ? <button className="primary-btn wide" onClick={startMultiplayer} disabled={busy || players.length < 1}><Play size={16} fill="currentColor"/> {busy ? 'INICIANDO...' : 'INICIAR PARTIDA'}</button> : <div className="waiting-note"><RefreshCw size={15}/> Aguardando o anfitrião iniciar...</div>}</> : <div className="multiplayer-round"><span className="eyebrow">A LETRA DA RODADA É</span><strong>{room.letter}</strong><p>Todos os jogadores receberam a mesma letra. A próxima etapa será sincronizar respostas e cronômetro.</p></div>}
          {notice && <div className="notice">{notice}</div>}
        </div>}
      </section>}
      <footer className="footer"><span>© 2026 NEXUS STOP</span><span>BUILT FOR QUICK MINDS <span className="footer-dot">◆</span></span><span>V 0.2.0 MULTIPLAYER</span></footer>
    </main>
  )
}
export default App
