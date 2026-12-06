import { useState, useEffect, useCallback } from "react";

const useCarouselScroll = (containerRef, deps = []) => {
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  const checkScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) {
      setShowLeftArrow(false);
      setShowRightArrow(false);
      return;
    }
    const { scrollLeft, scrollWidth, clientWidth } = container;
    const hasOverflow = scrollWidth > clientWidth + 2;
    setShowLeftArrow(hasOverflow && scrollLeft > 5);
    setShowRightArrow(
      hasOverflow && scrollLeft + clientWidth < scrollWidth - 5,
    );
  }, [containerRef]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      setShowLeftArrow(false);
      setShowRightArrow(false);
      return;
    }

    checkScroll();
    const timer = setTimeout(checkScroll, 120);

    container.addEventListener("scroll", checkScroll);
    window.addEventListener("resize", checkScroll);

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(checkScroll);
      resizeObserver.observe(container);
    }

    return () => {
      clearTimeout(timer);
      container.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [checkScroll, ...deps]);

  return { showLeftArrow, showRightArrow, checkScroll };
};

export default useCarouselScroll;
