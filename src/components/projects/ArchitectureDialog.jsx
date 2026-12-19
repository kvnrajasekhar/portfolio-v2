import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export default function ArchitectureDialog({ children, label, onClose, maxWidth = "72rem" }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={label}
      className="m-auto w-full border-0 bg-transparent p-0 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      style={{ maxWidth: `min(${maxWidth}, calc(100% - 24px))`, maxHeight: "calc(100dvh - 24px)" }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.target === event.currentTarget &&
          (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom)) onClose();
      }}
    >
      {children}
    </dialog>,
    document.body
  );
}
