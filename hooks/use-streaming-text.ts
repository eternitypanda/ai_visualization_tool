"use client"

import { useState, useEffect, useCallback, useRef } from "react"

export function useStreamingText(
  text: string,
  options: {
    speed?: number
    enabled?: boolean
    onComplete?: () => void
  } = {},
) {
  const { speed = 30, enabled = true, onComplete } = options
  const [displayedText, setDisplayedText] = useState("")
  const [isComplete, setIsComplete] = useState(false)
  const indexRef = useRef(0)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const reset = useCallback(() => {
    setDisplayedText("")
    setIsComplete(false)
    indexRef.current = 0
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
  }, [])

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    indexRef.current = 0

    const startTimeout = setTimeout(() => {
      setDisplayedText("")
      setIsComplete(false)

      if (!enabled || !text) {
        return
      }

      const streamText = () => {
        if (indexRef.current < text.length) {
          setDisplayedText(text.slice(0, indexRef.current + 1))
          indexRef.current += 1
          timeoutRef.current = setTimeout(streamText, speed)
        } else {
          setIsComplete(true)
          onComplete?.()
        }
      }

      timeoutRef.current = setTimeout(streamText, speed)
    }, 0)

    return () => {
      clearTimeout(startTimeout)
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [text, speed, enabled, onComplete])

  return { displayedText, isComplete, reset }
}

export function useProgressiveReveal<T>(
  items: T[],
  options: {
    delay?: number
    enabled?: boolean
    onAllRevealed?: () => void
  } = {},
) {
  const { delay = 500, enabled = true, onAllRevealed } = options
  const [revealedCount, setRevealedCount] = useState(0)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const reset = useCallback(() => {
    setRevealedCount(0)
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
  }, [])

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    const startTimeout = setTimeout(() => {
      setRevealedCount(0)

      if (!enabled || items.length === 0) {
        return
      }

      const revealNext = () => {
        setRevealedCount((prev) => {
          const next = prev + 1
          if (next < items.length) {
            timeoutRef.current = setTimeout(revealNext, delay)
          } else if (next === items.length) {
            onAllRevealed?.()
          }
          return next
        })
      }

      timeoutRef.current = setTimeout(revealNext, delay)
    }, 0)

    return () => {
      clearTimeout(startTimeout)
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [items, delay, enabled, onAllRevealed])

  const revealedItems = items.slice(0, revealedCount)
  const isAllRevealed = revealedCount >= items.length

  return { revealedItems, revealedCount, isAllRevealed, reset }
}
