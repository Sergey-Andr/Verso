"use client";
import { useEffect, useRef, useState } from "react";

// Управляет присутствием модалки в DOM с сохранением CSS-переходов
// появления и закрытия. Открытие: узел сначала монтируется в закрытом
// состоянии, и только на следующий кадр включается видимость — transition
// стартует из корректных начальных стилей. Закрытие: видимость снимается
// сразу, размонтирование откладывается до конца перехода.
// Пока модалка закрыта, её поддерево полностью отсутствует в DOM: нет
// композитных слоёв от will-change и полноэкранных blur-элементов.
export const usePresence = (isOpen: boolean, exitMs = 220) => {
  const [mounted, setMounted] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setMounted(true);
      // Два кадра: первый гарантирует коммит закрытых стилей после монтажа,
      // второй запускает переход к открытым.
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          setVisible(true);
        });
      });
    } else {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setVisible(false);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setMounted(false);
      }, exitMs);
    }
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [isOpen, exitMs]);

  return { mounted, visible };
};
