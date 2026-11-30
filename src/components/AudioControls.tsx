import { Volume2, Pause, Play, RotateCcw, Square, Loader2 } from 'lucide-react';
import type { SpeechAssistantState } from '../hooks/useSpeechAssistant';

export function VoiceWaveform({
  active,
  tone = 'teal',
}: {
  active: boolean;
  tone?: 'teal' | 'saffron';
}) {
  const barColor = tone === 'saffron' ? 'bg-[#D95D1E]' : 'bg-[#0F6A5C]';
  return (
    <span className="inline-flex items-center gap-1 h-4" aria-hidden="true">
      <span
        className={`w-0.5 h-3.5 rounded-full ${barColor} origin-center ${
          active ? 'animate-wave-bar-1' : 'opacity-30 scale-y-50'
        }`}
      />
      <span
        className={`w-0.5 h-4 rounded-full ${barColor} origin-center ${
          active ? 'animate-wave-bar-2' : 'opacity-30 scale-y-75'
        }`}
      />
      <span
        className={`w-0.5 h-3 rounded-full ${barColor} origin-center ${
          active ? 'animate-wave-bar-3' : 'opacity-30 scale-y-50'
        }`}
      />
      <span
        className={`w-0.5 h-4 rounded-full ${barColor} origin-center ${
          active ? 'animate-wave-bar-4' : 'opacity-30 scale-y-75'
        }`}
      />
      <span
        className={`w-0.5 h-2.5 rounded-full ${barColor} origin-center ${
          active ? 'animate-wave-bar-5' : 'opacity-30 scale-y-50'
        }`}
      />
    </span>
  );
}

interface AudioControlGroupProps {
  speech: SpeechAssistantState;
  audioId: string;
  onListen: () => void;
  languageLabel: string;
  compact?: boolean;
}

export function AudioControlGroup({
  speech,
  audioId,
  onListen,
  languageLabel,
  compact = false,
}: AudioControlGroupProps) {
  const isThisSynthesizing =
    speech.isSynthesizing && speech.activeAudioId === audioId;
  const isThisPlaying = speech.isSpeaking && speech.activeAudioId === audioId;
  const isThisPaused = isThisPlaying && speech.isPaused;

  const btnBase = compact
    ? 'min-h-[38px] px-3 py-1.5 text-xs'
    : 'min-h-[44px] px-4 py-2 text-sm';

  return (
    <div
      className="inline-flex flex-wrap items-center gap-1.5"
      role="group"
      aria-label={`Audio controls in ${languageLabel}`}
    >
      {isThisSynthesizing ? (
        <>
          <span
            className={`${btnBase} inline-flex items-center gap-1.5 font-semibold text-[#0F6A5C] bg-[#ECF6F4] border border-[#0F6A5C]/25 rounded-xl whitespace-nowrap`}
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            Preparing {languageLabel} audio…
          </span>
          <button
            type="button"
            onClick={speech.stopSpeaking}
            className={`${btnBase} inline-flex items-center gap-1.5 font-semibold text-[#9A3412] bg-[#FFF7ED] border border-[#FDBA74] hover:bg-[#FFEDD5] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            Cancel
          </button>
        </>
      ) : !isThisPlaying ? (
        <button
          type="button"
          onClick={onListen}
          disabled={!speech.synthesisSupported}
          className={`${btnBase} inline-flex items-center gap-1.5 font-semibold text-[#0E1D38] bg-[#F3EFE7] hover:bg-[#E7E0D3] rounded-xl disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
        >
          <Volume2 className="w-4 h-4 text-[#0F6A5C]" aria-hidden="true" />
          Listen ({languageLabel})
        </button>
      ) : (
        <>
          {isThisPaused ? (
            <button
              type="button"
              onClick={speech.resumeSpeaking}
              className={`${btnBase} inline-flex items-center gap-1.5 font-semibold text-white bg-[#0F6A5C] hover:bg-[#0B5549] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
            >
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              Resume
            </button>
          ) : (
            <button
              type="button"
              onClick={speech.pauseSpeaking}
              className={`${btnBase} inline-flex items-center gap-1.5 font-semibold text-[#0E1D38] bg-[#ECF6F4] border border-[#0F6A5C]/30 hover:bg-[#DDF0EC] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
            >
              <Pause className="w-3.5 h-3.5 text-[#0F6A5C]" aria-hidden="true" />
              Pause
            </button>
          )}

          <button
            type="button"
            onClick={onListen}
            className={`${btnBase} inline-flex items-center gap-1.5 font-medium text-[#0E1D38] bg-white border border-[#D8CFC1] hover:bg-[#F3EFE7] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Repeat
          </button>

          <button
            type="button"
            onClick={speech.stopSpeaking}
            className={`${btnBase} inline-flex items-center gap-1.5 font-semibold text-[#9A3412] bg-[#FFF7ED] border border-[#FDBA74] hover:bg-[#FFEDD5] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            Stop
          </button>
        </>
      )}
    </div>
  );
}
