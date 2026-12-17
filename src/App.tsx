import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BrainCircuit, Clock3, Crown, Gamepad2, Headphones, Plus, Radio, Sparkles, Trophy, Users, Zap } from 'lucide-react'

const CATEGORIES = ['Nome', 'Animal', 'Cidade', 'País', 'Fruta', 'Cor', 'Objeto', 'Profissão']
const LETTERS = 'ABCDEFGHIJKLMNOPRST'.split('')
type Answers = Record<string, string>

function App() {
  const [screen, setScreen] = useState<'home' | 'solo' | 'room'>('home')
  const [letter, setLetter] = useState('M')
  const [answers, setAnswers] = useState<Answers>({})
  const [seconds, setSeconds] = useState(90)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const [nickname, setNickname] = useState('Jogador')
  const [roomCode, setRoomCode] = useState('')
  const [notice, setNotice] = useState('')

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
  const enterRoom = () => setNotice('A conexão multiplayer será ativada na próxima etapa, após configurarmos as credenciais do Supabase.')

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
          <div className="hero-actions"><button className="primary-btn" onClick={startSolo}><Zap size={18} fill="currentColor"/> JOGAR AGORA <ArrowRight size={17}/></button><button className="secondary-btn" onClick={() => setScreen('room')}><Users size={18}/> MULTIPLAYER</button></div>
          <div className="hero-foot"><span><span className="tiny-dot"/> PARTIDAS RÁPIDAS</span><span><Radio size={13}/> EM TEMPO REAL EM BREVE</span></div>
        </div>
        <div className="core-visual"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/><div className="core-glow"/><div className="core"><span>N</span><small>NS // 001</small></div><div className="float-tag tag-top"><BrainCircuit size={15}/> MENTE ATIVA</div><div className="float-tag tag-bottom"><Zap size={14}/> DESAFIO INICIADO</div></div>
        <div className="section-heading"><div><span className="eyebrow">ESCOLHA SUA EXPERIÊNCIA</span><h2>Modos de jogo</h2></div><span className="section-count">01 — 03</span></div>
        <div className="mode-grid">
          <button className="mode-card featured" onClick={startSolo}><span className="mode-icon"><BrainCircuit/></span><span className="mode-tag">DISPONÍVEL</span><h3>Individual</h3><p>Treine seu raciocínio e supere seu próprio recorde.</p><span className="mode-link">JOGAR SOLO <ArrowRight size={15}/></span></button>
          <button className="mode-card" onClick={() => setScreen('room')}><span className="mode-icon purple"><Users/></span><span className="mode-tag soon">PRÓXIMA ETAPA</span><h3>Multiplayer</h3><p>Crie uma sala e desafie seus amigos online.</p><span className="mode-link">ACESSAR SALAS <ArrowRight size={15}/></span></button>
          <div className="mode-card locked"><span className="mode-icon blue"><Trophy/></span><span className="mode-tag soon">EM DESENVOLVIMENTO</span><h3>Competitivo</h3><p>Suba no ranking e conquiste seu lugar.</p><span className="mode-link">EM BREVE <ArrowRight size={15}/></span></div>
        </div>
        <div className="stats-strip"><div><Gamepad2/><span><b>01</b><small>MODO DISPONÍVEL</small></span></div><div><Clock3/><span><b>90s</b><small>TEMPO POR RODADA</small></span></div><div><Crown/><span><b>∞</b><small>POSSIBILIDADES</small></span></div><div><Headphones/><span><b>100%</b><small>FOCO NA DIVERSÃO</small></span></div></div>
      </section>}

      {screen === 'solo' && <section className="game-screen">
        <div className="game-head"><button className="back-btn" onClick={() => { setScreen('home'); setRunning(false) }}><ArrowLeft size={17}/> VOLTAR</button><span className="round-label">MODO INDIVIDUAL <i/> RODADA 01</span><div className="score-pill"><Trophy size={15}/> {score} PTS</div></div>
        <div className="round-banner"><div><span className="eyebrow">SUA LETRA É</span><div className="letter">{letter}</div><p>Preencha as categorias com palavras que começam com <b>{letter}</b>.</p></div><div className={seconds <= 15 ? 'timer urgent' : 'timer'}><Clock3 size={19}/><strong>00:{String(seconds).padStart(2,'0')}</strong><small>TEMPO RESTANTE</small></div></div>
        <div className="answers-grid">{CATEGORIES.map((cat, i) => <label className="answer-field" key={cat}><span><i>{String(i+1).padStart(2,'0')}</i>{cat}</span><input disabled={!running || finished} value={answers[cat] || ''} onChange={e => setAnswers(a => ({...a, [cat]: e.target.value}))} placeholder={`Digite ${cat.toLowerCase()}...`} /></label>)}</div>
        <div className="game-footer"><span>{Object.values(answers).filter(v => v.trim()).length} / {CATEGORIES.length} RESPOSTAS PREENCHIDAS</span>{!finished ? <button className="primary-btn" onClick={stopRound}>STOP! <Zap size={16}/></button> : <button className="primary-btn" onClick={startSolo}>NOVA RODADA <ArrowRight size={16}/></button>}</div>
        {finished && <div className="result-panel"><Trophy/><div><b>Rodada finalizada!</b><span>Você marcou {score} pontos. Confira suas respostas antes de iniciar outra rodada.</span></div></div>}
      </section>}

      {screen === 'room' && <section className="room-screen"><button className="back-btn" onClick={() => { setScreen('home'); setNotice('') }}><ArrowLeft size={17}/> VOLTAR AO MENU</button><div className="room-card"><div className="room-symbol"><Users size={27}/></div><span className="eyebrow">NEXUS NETWORK</span><h1>Jogue com seus amigos.</h1><p>Crie uma sala privada ou entre usando o código compartilhado pelo anfitrião.</p><label className="input-label">SEU NOME<input value={nickname} onChange={e => setNickname(e.target.value)} maxLength={18}/></label><button className="primary-btn wide" onClick={enterRoom}><Plus size={17}/> CRIAR NOVA SALA</button><div className="join-divider"><span/> OU ENTRE EM UMA SALA <span/></div><div className="join-row"><input value={roomCode} onChange={e => setRoomCode(e.target.value.toUpperCase())} maxLength={6} placeholder="CÓDIGO DA SALA"/><button className="secondary-btn" onClick={enterRoom}>ENTRAR <ArrowRight size={16}/></button></div>{notice && <div className="notice">{notice}</div>}</div></section>}
      <footer className="footer"><span>© 2026 NEXUS STOP</span><span>BUILT FOR QUICK MINDS <span className="footer-dot">◆</span></span><span>V 0.1.0 ALPHA</span></footer>
    </main>
  )
}
export default App