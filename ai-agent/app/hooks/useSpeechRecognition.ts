"use client";
import { useState } from "react";

export function useSpeechRecognition(
  setInput: (text: string) => void,
  sendMessage: (text: string) => void
) {
  const [isListening, setIsListening] = useState(false);

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Your browser does not support voice input. Please use Google Chrome."
      );
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);

    recognition.onresult = (event: any) => {
      const currentTranscript = event.results[0][0].transcript;
      setInput(currentTranscript);
      sendMessage(currentTranscript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      if (event.error === "network") {
        alert(
          "Voice input failed in Brave.\n\nBrave blocks Google's speech service by default.\n\nFix: Go to brave://settings/privacy and enable 'Use Google services for push messaging', or use the text input instead."
        );
      }
    };

    recognition.start();
  };

  return { isListening, startListening };
}
