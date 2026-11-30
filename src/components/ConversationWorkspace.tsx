import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  RefreshCw,
  ShieldAlert,
  AlertCircle,
  Check,
  X,
  Pause,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import type {
  ChatMessage,
  CitizenProfile,
  SpokenLanguageCode,
} from '../types/lokai';
import type { SpeechAssistantState } from '../hooks/useSpeechAssistant';
import { formatIncomeLabel } from '../engine/conversationEngine';
import { getLanguageShortLabel } from '../utils/languages';
import { AudioControlGroup, VoiceWaveform } from './AudioControls';

interface ConversationWorkspaceProps {
  messages: ChatMessage[];
  profile: CitizenProfile;
  language: SpokenLanguageCode;
  isBusy: boolean;
  speech: SpeechAssistantState;
  onSendMessage: (text: string) => void;
  onMicToggle: () => void;
  onRepeatLast: () => void;
  onSpeakMessage: (msg: ChatMessage) => void;
  onRestart: () => void;
}

export function ConversationWorkspace({
  messages,
  profile,
  language,
  isBusy,
  speech,
  onSendMessage,
  onMicToggle,
  onRepeatLast,
  onSpeakMessage,
  onRestart,
}: ConversationWorkspaceProps) {
  const [inputText, setInputText] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const langLabel = getLanguageShortLabel(language);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, speech.interimTranscript]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = inputText.trim();
    if (!clean || isBusy) return;
    setInputText('');
    onSendMessage(clean);
  };

  const profileSummaryItems: string[] = [];
  if (profile.state) profileSummaryItems.push(`State: ${profile.state}`);
  if (typeof profile.age === 'number') profileSummaryItems.push(`Age: ${profile.age}`);
  if (profile.familySituation === 'widow') profileSummaryItems.push('Category: Widow');
  else if (profile.familySituation === 'pwd') profileSummaryItems.push('Category: Disability');
  if (profile.occupation) {
    profileSummaryItems.push(`Occupation: ${profile.occupation.replace('_', ' ')}`);
  }
  if (profile.hasRationCard !== undefined) {
    profileSummaryItems.push(`Ration card: ${profile.hasRationCard ? 'Yes' : 'No'}`);
  }
  if (profile.annualIncomeBracket) {
    profileSummaryItems.push(`Income: ${formatIncomeLabel(profile.annualIncomeBracket)}`);
  }
  if (profile.ownsCultivableLand !== undefined) {
    profileSummaryItems.push(`Land: ${profile.ownsCultivableLand ? 'Yes' : 'No'}`);
  }
  if (profile.alreadyReceivingPension !== undefined) {
    profileSummaryItems.push(
      `Existing pension: ${profile.alreadyReceivingPension ? 'Yes' : 'No'}`
    );
  }

  const lastAssistantMessage = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant');

  const statusText = speech.isListening
    ? `Listening in ${langLabel}…`
    : isBusy
      ? 'Checking scheme eligibility…'
      : speech.isSynthesizing
        ? `Preparing ${langLabel} audio…`
        : speech.isSpeaking
          ? speech.isPaused
            ? `Audio paused (${langLabel})`
            : `Speaking in ${langLabel}…`
          : `Ready · Spoken audio: ${langLabel}`;

  return (
    <div className="bg-white border border-[#E2DACB] rounded-3xl flex flex-col overflow-hidden shadow-2xs">
      {/* Top Voice Controls & Live Status Bar */}
      <div className="px-5 py-3.5 border-b border-[#E2DACB] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[#0E1D38]">
              LokAI Voice Assistant
            </h2>
            {(speech.isListening || (speech.isSpeaking && !speech.isPaused)) && (
              <VoiceWaveform
                active={true}
                tone={speech.isListening ? 'saffron' : 'teal'}
              />
            )}
          </div>
          <p className="text-xs text-[#475569] mt-0.5">{statusText}</p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {speech.isSpeaking && (
            <>
              {speech.isPaused ? (
                <button
                  type="button"
                  onClick={speech.resumeSpeaking}
                  className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0F6A5C] hover:bg-[#0B5549] rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  Resume
                </button>
              ) : (
                <button
                  type="button"
                  onClick={speech.pauseSpeaking}
                  className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E1D38] bg-[#ECF6F4] border border-[#0F6A5C]/30 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Pause className="w-3.5 h-3.5 text-[#0F6A5C]" aria-hidden="true" />
                  Pause
                </button>
              )}
              <button
                type="button"
                onClick={speech.stopSpeaking}
                className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#B93815] hover:bg-[#992C0F] rounded-xl cursor-pointer whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Stop
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onRepeatLast}
            disabled={!lastAssistantMessage || !speech.synthesisSupported}
            className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E1D38] bg-white border border-[#D8CFC1] rounded-xl hover:bg-[#F2EEE6] disabled:opacity-45 cursor-pointer whitespace-nowrap"
            title="Repeat LokAI's last spoken reply"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Repeat
          </button>

          <button
            type="button"
            onClick={() => speech.setAutoSpeakReplies(!speech.autoSpeakReplies)}
            className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E1D38] bg-white border border-[#D8CFC1] rounded-xl hover:bg-[#F2EEE6] cursor-pointer whitespace-nowrap"
            aria-pressed={speech.autoSpeakReplies}
            title="Toggle automatic audio replies for short questions"
          >
            {speech.autoSpeakReplies ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#0F6A5C]" aria-hidden="true" />
                Auto Audio
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                Audio Manual
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E1D38] bg-white border border-[#D8CFC1] rounded-xl hover:bg-[#F2EEE6] cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Restart
          </button>
        </div>
      </div>

      {/* Live Understood Citizen Details */}
      {profileSummaryItems.length > 0 && (
        <div className="px-5 py-3 bg-[#F2EEE6]/70 border-b border-[#E2DACB] text-xs sm:text-sm text-[#0E1D38]">
          <span className="font-semibold text-[#0F6A5C] mr-2">
            Understood details:
          </span>
          <span className="leading-relaxed">
            {profileSummaryItems.join(' · ')}
          </span>
          <span className="block text-xs text-[#64748B] mt-0.5">
            Say or type “No, my age is 60” anytime to update a detail without restarting.
          </span>
        </div>
      )}

      {/* Message Thread (English-Only Visual Text + Per-Message Audio Controls) */}
      <div
        className="flex-1 overflow-y-auto px-5 py-5 space-y-4 min-h-[340px] max-h-[540px]"
        aria-live="polite"
      >
        {messages.map((msg, idx) => {
          const isLatestAssistant =
            msg.role === 'assistant' && idx === messages.length - 1;

          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[88%] rounded-2xl px-4 py-3.5 text-base leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#0E1D38] text-white'
                    : msg.privacyWarning
                      ? 'bg-[#FFF7ED] border border-[#FDBA74] text-[#9A3412]'
                      : 'bg-[#FAF8F4] border border-[#E2DACB] text-[#0E1D38]'
                }`}
              >
                {msg.privacyWarning && (
                  <div className="flex items-center gap-1.5 font-semibold text-sm mb-1">
                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    Privacy Protection Notice
                  </div>
                )}
                <p>{msg.text}</p>

                {msg.role === 'assistant' && (
                  <div className="mt-3 pt-2.5 border-t border-[#E2DACB]/80 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[#64748B]">
                      LokAI · {msg.timestamp}
                    </span>
                    <AudioControlGroup
                      speech={speech}
                      audioId={`msg-${msg.id}`}
                      onListen={() => onSpeakMessage(msg)}
                      languageLabel={langLabel}
                      compact
                    />
                  </div>
                )}
              </div>

              {/* Large Touch-Friendly YES/NO & Quick Reply Buttons */}
              {isLatestAssistant && msg.quickReplies && msg.quickReplies.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2.5 w-full">
                  {msg.quickReplies.map((qr) => {
                    const isYes = qr.variant === 'yes';
                    const isNo = qr.variant === 'no';
                    return (
                      <button
                        key={qr.label}
                        type="button"
                        disabled={isBusy}
                        onClick={() => onSendMessage(qr.value)}
                        className={`min-h-[48px] px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold rounded-xl transition-colors cursor-pointer ${
                          isYes
                            ? 'bg-[#0F6A5C] text-white hover:bg-[#0B5549]'
                            : isNo
                              ? 'bg-white text-[#0E1D38] border-2 border-[#0E1D38]/30 hover:border-[#0E1D38] hover:bg-[#F2EEE6]'
                              : 'bg-white text-[#0E1D38] border border-[#D8CFC1] hover:border-[#0F6A5C] hover:text-[#0F6A5C]'
                        }`}
                      >
                        {isYes && <Check className="w-4 h-4" aria-hidden="true" />}
                        {isNo && <X className="w-4 h-4" aria-hidden="true" />}
                        {qr.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          );
        })}

        {isBusy && (
          <div className="flex items-center gap-2 text-sm text-[#475569] px-2">
            <VoiceWaveform active={true} tone="teal" />
            <span>Processing your details…</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Live Speech Preview & Honest Voice Error/Fallback Banner */}
      {(speech.interimTranscript ||
        speech.speechError ||
        speech.voiceUnavailableNotice) && (
        <div className="px-5 py-2.5 border-t border-[#E2DACB] bg-[#FAF8F4] space-y-1.5">
          {speech.interimTranscript && (
            <p className="text-sm text-[#0E1D38]" aria-live="polite">
              <span className="font-semibold text-[#D95D1E]">Listening:</span> “
              {speech.interimTranscript}”
            </p>
          )}
          {(speech.speechError || speech.voiceUnavailableNotice) && (
            <div
              className="flex items-start gap-2 text-xs sm:text-sm text-[#9A3412]"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{speech.speechError ?? speech.voiceUnavailableNotice}</span>
            </div>
          )}
        </div>
      )}

      {/* Voice + Text Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-[#E2DACB] bg-[#FAF8F4] flex items-center gap-2.5"
      >
        <button
          type="button"
          onClick={onMicToggle}
          aria-pressed={speech.isListening}
          aria-label={
            speech.isListening
              ? 'Stop voice input'
              : `Speak in ${langLabel} or mixed English`
          }
          className={`relative min-h-[50px] min-w-[50px] w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0 transition-colors cursor-pointer ${
            speech.isListening
              ? 'bg-[#B93815] ring-4 ring-[#D95D1E]/30'
              : 'bg-[#D95D1E] hover:bg-[#BE4E16]'
          }`}
        >
          {speech.isListening ? (
            <MicOff className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Mic className="w-5 h-5" aria-hidden="true" />
          )}
        </button>

        <label htmlFor="chat-composer-input" className="sr-only">
          Reply to LokAI
        </label>
        <input
          id="chat-composer-input"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={`Speak or type in English or ${langLabel}-English…`}
          className="flex-1 min-h-[50px] px-4 py-2.5 text-base text-[#0E1D38] bg-white border border-[#D8CFC1] rounded-xl placeholder:text-[#64748B]"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || isBusy}
          className="min-h-[50px] px-5 py-2.5 inline-flex items-center justify-center gap-1.5 text-sm sm:text-base font-semibold text-white bg-[#0E1D38] rounded-xl hover:bg-[#192D54] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
