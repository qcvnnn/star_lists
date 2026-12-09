import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { invoke } from '@tauri-apps/api/core'
import './styles.css'

const fallback = new URL('./default-star.jpg', window.location.href).href
const icons = './icons/'
function mediaUrl(value, host, defaultUrl = fallback) {
  if (!value) return defaultUrl
  try {
    const url = new URL(value, 'http://' + host + ':8000')
    if (['localhost', '127.0.0.1', '0.0.0.0'].includes(url.hostname)) url.hostname = host
    return ['http:', 'https:'].includes(url.protocol) ? url.href : defaultUrl
  } catch { return defaultUrl }
}

function FeedPage({ card, host, onNext }) {
  const [expanded, setExpanded] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)
  const poster = mediaUrl(card.image_url, host)
  const video = card.video_url === '/static/media/default-star.mp4'
    ? ''
    : mediaUrl(card.video_url, host, '')
  const description = card.description || 'Описание пока не добавлено.'
  const date = card.received_date?.split('-').reverse().join('.') || '—'
  return <article className="feed-page">
    {video && !videoFailed
      ? <video className="star-video" src={video} poster={poster} autoPlay muted loop playsInline onError={() => setVideoFailed(true)} />
      : <img className="star-video" src={poster} alt={card.title} onError={event => {
        if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback
      }} />}
    <div className="feed-shade" />
    <div className="feed-overlay">
      <div className="feed-description">
        <div className="feed-heading">
          <img className="avatar" src={poster} alt="" onError={event => {
            if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback
          }} />
          <h1>{card.title}</h1>
        </div>
        <p>{!expanded && description.length > 120 ? description.slice(0, 120) + '…' : description}</p>
        {description.length > 120 && <button className="more-button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Меньше' : 'Больше'}
        </button>}
      </div>
      <div className="feed-facts">
        <span title="Дата получения"><img src={icons + 'calendar.svg'} alt="Дата получения" />{date}</span>
        <span title="Планеты в зоне обитаемости"><img src={icons + 'planet.svg'} alt="Планеты в зоне обитаемости" />{card.habitable_planets ?? '—'}</span>
        {card.likes_count != null && <span title="Количество лайков">♡ {card.likes_count}</span>}
        <button className="next-button" aria-label="Следующая звезда" disabled={!onNext} onClick={onNext}>→</button>
      </div>
    </div>
  </article>
}

function BottomNav({ page, onFeed, onCatalog }) {
  return <nav className="bottom-nav" aria-label="Основная навигация">
    <button className="nav-link" aria-current={page === 'feed' ? 'page' : undefined} onClick={onFeed}>
      <img src={icons + 'feed.svg'} alt="" />Лента
    </button>
    <button className="nav-link" disabled><img src={icons + 'add.svg'} alt="" />Добавление</button>
    <button className="nav-link" aria-current={page === 'catalog' ? 'page' : undefined} onClick={onCatalog}>
      <img src={icons + 'grid.svg'} alt="" />Плитка
    </button>
    <button className="nav-link" disabled><span aria-hidden="true" className="login-icon">♙</span>Вход</button>
  </nav>
}

const host = import.meta.env.VITE_SERVER_IP || '172.16.242.254'

function App() {
  const [cards, setCards] = useState([])
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [selected, setSelected] = useState(null)
  const [page, setPage] = useState('catalog')
  const [feedId, setFeedId] = useState(null)
  const [results, setResults] = useState(null)
  const [network, setNetwork] = useState('')
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const loadVersion = useRef(0)
  const lookupVersion = useRef(0)

  async function refresh() {
    const version = ++loadVersion.current
    lookupVersion.current++
    setSearching(false)
    setResults(null)
    setNetwork('Загружаем каталог…')
    try {
      const data = await invoke('load_catalog', { host })
      if (version !== loadVersion.current) return
      setCards(data)
      setNetwork('')
    } catch (err) {
      if (version === loadVersion.current) {
        console.error('Не удалось загрузить каталог', err)
        setNetwork('Не удалось подключиться к серверу. Попробуйте обновить каталог.')
      }
    }
  }

  useEffect(() => { void refresh() }, [])

  async function search(file) {
    if (!file) return
    const version = ++lookupVersion.current
    setSearching(true)
    setError('')
    setResults(null)
    try {
      const { findSimilar } = await import('./clip.js')
      const visible = cards.filter(matchesFilters)
      const found = await findSimilar(file, visible)
      if (version === lookupVersion.current) setResults(found)
    } catch (err) {
      if (version === lookupVersion.current) setError(String(err))
    } finally {
      if (version === lookupVersion.current) setSearching(false)
    }
  }

  function matchesFilters(card) {
    return card.title.toLocaleLowerCase('ru').includes(name.trim().toLocaleLowerCase('ru'))
      && (!date || card.received_date === date)
  }

  function resetSearch() {
    lookupVersion.current++
    setResults(null)
    setSearching(false)
    setError('')
  }

  const card = results?.find(item => item.id === selected) ?? cards.find(item => item.id === selected)
  const feedIndex = Math.max(0, cards.findIndex(item => item.id === feedId))
  const feedCard = cards[feedIndex]
  const filtered = (results ?? cards).filter(matchesFilters)
  const image = item => <img src={mediaUrl(item.image_url, host)} alt={item.title}
    onError={event => { if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback }} />

  return <main className="app-shell">
    <div className="app-content">
    {page === 'catalog' && !card && <header><h1>Звёздные системы</h1>
      <button onClick={refresh}>Обновить каталог</button>
      {network && <p role="status">{network}</p>}
    </header>}
    {page === 'feed' ? <section className="feed-view" aria-label="Лента">
      {feedCard ? <FeedPage key={feedCard.id} card={feedCard} host={host}
        onNext={cards.length > 1 ? () => setFeedId(cards[(feedIndex + 1) % cards.length].id) : undefined} />
        : <div className="empty-feed"><h1>Лента</h1><p role="status">{network || 'Карточки не найдены'}</p>
          <button onClick={() => setPage('catalog')}>Перейти в плитку</button></div>}
    </section> : card ? <section className="details">
      <button onClick={() => setSelected(null)}>← К каталогу</button>
      {image(card)}
      <h2>{card.title}</h2>
      {card.score !== undefined && <p>Сходство: {card.score.toFixed(3)}</p>}
      <p>{card.description || 'Описание пока не добавлено.'}</p>
      <p>Дата получения: {card.received_date || '—'}</p>
      <p>Планет в зоне обитаемости: {card.habitable_planets ?? '—'}</p>
    </section> : <>
      <section className="filters">
        <label>Название <input value={name} onChange={event => { setName(event.target.value); resetSearch() }} /></label>
        <label>Дата получения <input type="date" value={date} onChange={event => { setDate(event.target.value); resetSearch() }} /></label>
        <label>Поиск по изображению <input type="file" accept="image/*" disabled={!cards.length || searching}
          onChange={event => { void search(event.target.files[0]); event.target.value = '' }} /></label>
        {(results || searching || error) && <button onClick={resetSearch}>Сбросить поиск по фото</button>}
      </section>
      {searching && <p role="status">Сравниваем изображение с описаниями. При первом запуске загружается модель CLIP.</p>}
      {error && <p role="alert">{error}</p>}
      {!searching && !filtered.length && <p>Карточки не найдены</p>}
      <section className="catalog">{filtered.map(item => <article key={item.id}>
        {image(item)}<h2>{item.title}</h2>
        {item.score !== undefined && <p>Сходство: {item.score.toFixed(3)}</p>}
        <button onClick={() => setSelected(item.id)}>Подробнее</button>
      </article>)}</section>
    </>}
    </div>
    <BottomNav page={page} onFeed={() => setPage('feed')} onCatalog={() => {
      setSelected(null)
      setPage('catalog')
    }} />
  </main>
}

createRoot(document.getElementById('root')).render(<App />)
