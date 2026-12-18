export function trackHeapEvent(eventName, properties) {
  if (typeof window !== "undefined" && window.heap) {
    window.heap.track(eventName, properties)
  }
}

export function HeapTrackedButton({
  onClick,
  eventName,
  children,
  ...props
}) {
  const handleClick = (e) => {
    trackHeapEvent(eventName)
    onClick?.()
  }

  return (
    <button onClick={handleClick} {...props}>
      {children}
    </button>
  )
}
