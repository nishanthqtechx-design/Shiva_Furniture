// src/components/ScrollNavigator.jsx
import React, { useEffect, useState } from "react";
import { BiUpArrowAlt } from "react-icons/bi";
import { FaWhatsapp } from "react-icons/fa";
import { storeWhatsAppNumber } from "../../utils/storeContact";
import ChatBot from "./ChatBot";

const ScrollNavigator = () => {
  const [chatOpen, setChatOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const updateScrollTopVisibility = () => {
      setShowScrollTop(window.scrollY > 300);
    };

    updateScrollTopVisibility();
    window.addEventListener("scroll", updateScrollTopVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollTopVisibility);
  }, []);

  return (
    <>
      <div className="fixed right-4 bottom-5 z-30 flex flex-col items-center gap-3">
        <a
          href={`https://wa.me/${storeWhatsAppNumber}`}
          target="_blank"
          rel="noreferrer"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md transition hover:scale-105 hover:bg-[#1DA851] md:h-12 md:w-12"
          aria-label="Chat with us on WhatsApp"
          title="WhatsApp"
        >
          <FaWhatsapp size={25} className="h-5 w-5 md:h-[25px] md:w-[25px]" aria-hidden="true" />
        </a>
        {/* Floating ChatBot Toggle Button */}
        <button
          className="chatbot-fab relative"
          onClick={() => setChatOpen((prev) => !prev)}
          aria-label="Open AI Shopping Assistant"
          title="AI Shopping Assistant"
        >
          {chatOpen ? (
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          )}
          {!chatOpen && <span className="chatbot-fab-pulse" />}
        </button>
        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#ab440d]/25 bg-white text-[#ab440d] shadow-md transition hover:-translate-y-1 hover:border-[#ab440d] hover:bg-[#fff3e3] hover:text-[#7b310b] md:h-12 md:w-12"
            aria-label="Scroll to top"
            title="Scroll to top"
          >
            <BiUpArrowAlt size={26} className="h-5 w-5 md:h-[26px] md:w-[26px]" aria-hidden="true" />
          </button>
        )}
      </div>

      <ChatBot isOpen={chatOpen} onClose={() => setChatOpen(false)} />
    </>
  );
};

export default ScrollNavigator;