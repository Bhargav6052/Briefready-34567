"use client";
import { useEffect, useRef, useState } from "react";
import type { Project } from "../lib/project";

function pcm(samples: Float32Array, rate: number) {
  const size = Math.floor((samples.length * 16000) / rate),
    bytes = new Uint8Array(size * 2),
    view = new DataView(bytes.buffer);
  for (let i = 0; i < size; i++)
    view.setInt16(
      i * 2,
      Math.max(-1, Math.min(1, samples[Math.floor((i * rate) / 16000)])) *
        32767,
      true,
    );
  return btoa(String.fromCharCode(...bytes));
}
export function LiveVoice({
  project,
  interviewContext,
  interviewToken,
  propose,
  language,
  save,
}: {
  project?: Project;
  interviewContext?: string;
  interviewToken?: string;
  propose?: (s: string) => void;
  language: string;
  save: (s: string) => void;
}) {
  const [status, S] = useState("Offline"),
    [transcript, T] = useState(""),
    [assistant, U] = useState(""),
    [spokenLanguage, G] = useState(language),
    [session, A] = useState(false),
    [ready, H] = useState(false),
    [recording, V] = useState(false),
    [automatic, setAutomatic] = useState(false);
  const providerContext = project ? summary(project) : interviewContext || "";
  const toggle = useRef(() => {});
  const cleanup = useRef<() => void>(() => {});
  useEffect(() => () => cleanup.current(), []);
  async function start() {
    if (
      typeof window.AudioContext !== "function" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      S(
        "Voice is unavailable in this browser. Type your answer in the transcript box, then review and save it.",
      );
      return;
    }
    if (
      session ||
      !confirm(
        "Share microphone audio and the displayed project context with Google Gemini? Audio is not saved by BriefReady.",
      )
    )
      return;
    A(true);
    H(false);
    V(false);
    S("Connecting…");

    let context: AudioContext;
    try {
      context = new AudioContext();
    } catch {
      A(false);
      S("Audio could not start. Continue in text using the transcript box.");
      return;
    }
    const connectionTimer = window.setTimeout(() => {
      cleanup.current();
      A(false);
      S(
        "Voice connection timed out. Your transcript is preserved. Continue in text or reconnect.",
      );
    }, 20000);
    const timer = window.setTimeout(() => {
      cleanup.current();
      A(false);
      S("Session ended. Continue in text or reconnect.");
    }, 5 * 60000);
    let socket: WebSocket | undefined,
      stream: MediaStream | undefined,
      ended = false,
      next = 0;
    const queued = new Set<AudioBufferSourceNode>();
    function silence() {
      for (const source of queued) source.stop();
      queued.clear();
      next = context.currentTime;
    }
    cleanup.current = () => {
      if (ended) return;
      ended = true;
      H(false);
      V(false);
      clearTimeout(timer);
      clearTimeout(connectionTimer);
      socket?.close();
      stream?.getTracks().forEach((t) => t.stop());
      silence();
      void context.close();
    };
    try {
      await context.resume();
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      if (ended) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const response = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          consent: true,
          language: spokenLanguage,
          context: providerContext,
          automatic,
          interviewToken,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      if (ended) return;
      await context.audioWorklet.addModule("/voice-input.js");
      if (ended) return;
      const input = context.createMediaStreamSource(stream),
        work = new AudioWorkletNode(context, "briefready-voice-input"),
        muted = context.createGain();
      muted.gain.value = 0;
      work.connect(muted);
      muted.connect(context.destination);
      socket = new WebSocket(
        "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=" +
          encodeURIComponent(data.token),
      );
      socket.binaryType = "arraybuffer";
      socket.onopen = () => socket?.send(JSON.stringify({ setup: data.setup }));
      socket.onclose = () => {
        if (!ended) {
          cleanup.current();
          A(false);
          S("Voice connection closed. Continue in text or reconnect.");
        }
      };
      socket.onerror = () => {
        cleanup.current();
        A(false);
        S("Voice connection failed. Continue in text.");
      };
      let capturing = false;
      const pending: number[] = [];
      toggle.current = () => {
        if (socket?.readyState !== WebSocket.OPEN) return;
        if (capturing) {
          if (pending.length)
            socket.send(
              JSON.stringify({
                realtimeInput: {
                  audio: {
                    data: pcm(
                      new Float32Array(pending.splice(0)),
                      context.sampleRate,
                    ),
                    mimeType: "audio/pcm;rate=16000",
                  },
                },
              }),
            );
          socket.send(JSON.stringify({ realtimeInput: { activityEnd: {} } }));
          S("Waiting for reply…");
        } else {
          silence();
          socket.send(JSON.stringify({ realtimeInput: { activityStart: {} } }));
          S("Listening");
        }
        capturing = !capturing;
        V(capturing);
      };
      socket.onmessage = (e) => {
        if (ended) return;
        let message;
        try {
          message = JSON.parse(
            typeof e.data === "string"
              ? e.data
              : new TextDecoder().decode(e.data),
          );
        } catch {
          return;
        }
        if (message.setupComplete) {
          clearTimeout(connectionTimer);
          S(automatic ? "Listening" : "Ready to speak");
          H(true);
          input.connect(work);
          return;
        }
        const content = message.serverContent;
        if (!content) return;
        if (content.interrupted) silence();
        if (content.outputTranscription?.text)
          U((t) => (t + content.outputTranscription.text).slice(0, 15000));
        if (content.inputTranscription?.text)
          T((t) => (t + content.inputTranscription.text).slice(0, 15000));
        for (const part of content.modelTurn?.parts || []) {
          if (!part.inlineData?.mimeType?.includes("audio/pcm")) continue;
          if (
            typeof part.inlineData.data !== "string" ||
            part.inlineData.data.length > 350000
          )
            continue;
          let raw: string;
          try {
            raw = atob(part.inlineData.data);
          } catch {
            continue;
          }
          const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0)),
            view = new DataView(bytes.buffer);
          const rate = Number(
            part.inlineData.mimeType.match(/rate=(\d+)/)?.[1] || 24000,
          );
          if (
            !Number.isFinite(rate) ||
            rate < 8000 ||
            rate > 96000 ||
            bytes.length < 2
          )
            continue;
          const buffer = context.createBuffer(
              1,
              Math.floor(bytes.length / 2),
              rate,
            ),
            output = buffer.getChannelData(0);
          for (let i = 0; i < output.length; i++)
            output[i] = view.getInt16(i * 2, true) / 32768;
          const source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(context.destination);
          queued.add(source);
          source.onended = () => {
            queued.delete(source);
            if (!queued.size && !ended)
              S(capturing || automatic ? "Listening" : "Ready to speak");
          };
          const at = Math.max(next, context.currentTime);
          source.start(at);
          next = at + buffer.duration;
          S("Speaking");
        }
      };
      work.port.onmessage = (e) => {
        if (
          (!capturing && !automatic) ||
          socket?.readyState !== WebSocket.OPEN ||
          socket.bufferedAmount > 65536
        )
          return;
        for (const sample of e.data as Float32Array) pending.push(sample);
        if (pending.length < context.sampleRate / 25) return;
        const audio = {
          data: pcm(new Float32Array(pending.splice(0)), context.sampleRate),
          mimeType: "audio/pcm;rate=16000",
        };
        socket.send(JSON.stringify({ realtimeInput: { audio } }));
      };
    } catch (e) {
      cleanup.current();
      A(false);
      S(
        e instanceof Error && e.message.includes("Continue in text")
          ? e.message
          : "Voice unavailable. Check microphone permissions or continue in text.",
      );
    }
  }
  return (
    <article>
      <p role="status">{status}</p>
      <details>
        <summary>Context sent with voice</summary>
        <pre>{providerContext}</pre>
      </details>
      <label>
        Conversation language
        <select
          disabled={session}
          value={spokenLanguage}
          onChange={(e) => G(e.target.value)}
        >
          {[
            "Automatic",
            "English",
            "Hindi",
            "Telugu",
            "Tamil",
            "Hinglish",
            "Telugu-English",
          ].map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          disabled={session}
          checked={automatic}
          onChange={(e) => setAutomatic(e.target.checked)}
        />{" "}
        Detect speech turns automatically
      </label>
      <button disabled={session} onClick={start}>
        Start voice conversation
      </button>{" "}
      {!automatic && (
        <button disabled={!ready} onClick={() => toggle.current()}>
          {recording ? "Send audio turn" : "Speak"}
        </button>
      )}
      <button
        disabled={!session}
        onClick={() => {
          cleanup.current();
          A(false);
          S("Session ended.");
        }}
      >
        End conversation
      </button>
      {assistant && (
        <details>
          <summary>Assistant transcript</summary>
          <pre>{assistant}</pre>
        </details>
      )}
      <label>
        Review and correct your transcript
        <textarea
          value={transcript}
          maxLength={15000}
          onChange={(e) => T(e.target.value)}
        />
      </label>
      <p>
        You can type here if voice is unavailable. Review the wording before
        saving it as evidence; this does not approve requirements.
      </p>
      <button
        disabled={session || !transcript.trim()}
        onClick={() => save(transcript.trim())}
      >
        {interviewToken
          ? "Use reviewed transcript as answer"
          : "Save reviewed transcript as source"}
      </button>
      {propose && (
        <button
          disabled={session || !transcript.trim()}
          onClick={() => propose(transcript.trim())}
        >
          Save transcript and open BriefBrain
        </button>
      )}
      {!session && (transcript || assistant) && (
        <button
          onClick={() => {
            T("");
            U("");
          }}
        >
          Clear unsaved transcript
        </button>
      )}
    </article>
  );
}
function summary(p: Project) {
  return [
    p.sources[0],
    ...p.questions.map((q) => [q.text, q.answer].filter(Boolean).join(" ")),
  ]
    .join("\n")
    .slice(0, 4000);
}
