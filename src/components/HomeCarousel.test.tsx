import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { HomeCarousel } from './HomeCarousel'

it('rotates three covers and pauses when the viewer picks one', () => {
  vi.useFakeTimers()
  try {
    const { unmount } = render(<HomeCarousel />)
    expect(screen.getByRole('img')).toHaveAccessibleName(/第 1 张/)
    act(() => vi.advanceTimersByTime(5500))
    expect(screen.getByRole('img')).toHaveAccessibleName(/第 2 张/)
    fireEvent.click(screen.getByRole('button', { name: '显示第 3 张' }))
    act(() => vi.advanceTimersByTime(11000))
    expect(screen.getByRole('img')).toHaveAccessibleName(/第 3 张/)
    expect(screen.getByRole('button', { name: '播放' })).toBeEnabled()
    unmount()
  } finally {
    vi.useRealTimers()
  }
})
