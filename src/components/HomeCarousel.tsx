import { useEffect, useState } from 'react'

const slides = [1, 2, 3]

export function HomeCarousel() {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!playing) return
    const interval = window.setInterval(() => setIndex((current) => (current + 1) % slides.length), 5500)
    return () => window.clearInterval(interval)
  }, [playing])

  return (
    <section className="home-carousel" aria-label="项目封面轮播">
      <div>
        <h2>空间项目封面</h2>
        <p>餐饮、零售和办公空间的封面排版参考。</p>
        <a href="#layout-editor">开始排版 ↓</a>
        <div className="home-carousel-controls" role="group" aria-label="轮播控制">
          {slides.map((slide, target) => (
            <button key={slide} type="button" aria-label={`显示第 ${slide} 张`} aria-pressed={index === target}
              onClick={() => { setIndex(target); setPlaying(false) }}>{slide}</button>
          ))}
          <button type="button" onClick={() => setPlaying(!playing)}>{playing ? '暂停' : '播放'}</button>
        </div>
      </div>
      <div className="home-carousel-images" aria-live={playing ? 'off' : 'polite'}>
        {slides.map((slide, target) => (
          <img key={slide} hidden={index !== target} width="1200" height="1600"
            src={`${import.meta.env.BASE_URL}home-covers/project-${slide}.jpg`} alt={`空间设计项目封面合集，第 ${slide} 张`} />
        ))}
      </div>
    </section>
  )
}
