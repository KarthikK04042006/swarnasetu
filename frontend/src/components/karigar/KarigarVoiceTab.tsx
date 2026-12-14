import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../../api/client';
import type { KarigarTranslations } from '../../i18n/translations';
import type { LanguageCode, Order, VoiceParseResponse } from '../../types/contract';
import { formatGrams } from '../../utils/format';
import { EntryTypeBadge } from '../StatusBadge';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

const SPEECH_LOCALE: Record<LanguageCode, string> = {
  kn: 'kn-IN',
  hi: 'hi-IN',
  en: 'en-IN',
};

interface KarigarVoiceTabProps {
  t: KarigarTranslations;
  language: LanguageCode;
  karigarId: string;
  orders: Order[];
}

export function KarigarVoiceTab({
  t,
  language,
  karigarId,
  orders,
}: KarigarVoiceTabProps) {
  const queryClient = useQueryClient();
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<VoiceParseResponse | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const win = window as WindowWithSpeech;
  const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
  const speechSupported = Boolean(SpeechCtor);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const parseMutation = useMutation({
    mutationFn: (text: string) =>
      api.parseVoice({
        transcript: text,
        language,
        karigar_id: karigarId,
      }),
    onSuccess: (data) => {
      setParsed(data);
      setSelectedOrderId(data.draft.order_id ?? orders[0]?.id ?? '');
      setSavedEntryId(null);
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!parsed) throw new Error('No parsed draft');
      const orderId = selectedOrderId || parsed.draft.order_id || orders[0]?.id;
      if (!orderId) {
        throw new Error('Please choose an order first.');
      }
      return api.createLedgerEntry({
        order_id: orderId,
        karigar_id: karigarId,
        type: parsed.draft.type,
        gold_weight_mg: parsed.draft.gold_weight_mg,
        amount_inr: parsed.draft.type === 'PAYMENT' ? 0 : null,
        purity: parsed.draft.purity ?? '22K',
        note: parsed.draft.note,
        created_by: 'karigar',
      });
    },
    onSuccess: (created) => {
      setSavedEntryId(created.id);
      setParsed(null);
      setTranscript('');
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  function startListening() {
    if (!SpeechCtor) {
      setSpeechError(t.speechUnsupported);
      return;
    }
    setSpeechError(null);
    setSavedEntryId(null);
    try {
      const recognition = new SpeechCtor();
      recognition.lang = SPEECH_LOCALE[language];
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let latest = '';
      recognition.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          parts.push(event.results[i][0].transcript);
        }
        latest = parts.join(' ').trim();
        setTranscript(latest);
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        setSpeechError(`${t.speechUnsupported} (${event.error})`);
      };

      recognition.onend = () => {
        setIsListening(false);
        if (latest.trim().length > 0) {
          parseMutation.mutate(latest.trim());
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setSpeechError(t.speechUnsupported);
    }
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setIsListening(false);
  }

  function handleReadAloud(text: string) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LOCALE[language];
    window.speechSynthesis.speak(utterance);
  }

  function handleReset() {
    setParsed(null);
    setSavedEntryId(null);
    parseMutation.reset();
    confirmMutation.reset();
  }

  const matchedOrder = orders.find((o) => o.id === selectedOrderId);

  return (
    <section aria-label={t.voiceTitle} className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#2B1B12]">{t.voiceTitle}</h2>
        <p className="text-sm text-[#5B3E2B]">{t.voiceSubtitle}</p>
      </div>

      {savedEntryId && (
        <div
          role="status"
          className="rounded-2xl bg-[#E3F2EC] border border-[#24614B]/30 p-4 flex items-start gap-3"
        >
          <CheckCircle2 className="w-6 h-6 text-[#24614B] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[#24614B] text-base">{t.entrySavedTitle}</p>
            <p className="text-sm text-[#24614B]/90 mt-0.5">
              {t.entrySavedNote} ({savedEntryId})
            </p>
          </div>
        </div>
      )}

      {!parsed ? (
        <div className="rounded-2xl bg-[#2B1B12] text-white p-5 shadow-md space-y-5 border border-[#C99A2E]/35">
          <div className="flex flex-col items-center justify-center py-3">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`w-28 h-28 rounded-full flex flex-col items-center justify-center gap-1.5 shadow-lg transition-transform active:scale-95 cursor-pointer border-4 ${
                isListening
                  ? 'bg-[#7A1F28] border-[#F9E6E8] animate-pulse'
                  : 'bg-[#C99A2E] hover:bg-[#D8AD46] text-[#1D110A] border-[#FBF4DF]/40'
              }`}
            >
              {isListening ? (
                <MicOff className="w-10 h-10 text-white" />
              ) : (
                <Mic className="w-10 h-10" />
              )}
            </button>
            <p className="mt-3 text-base font-bold text-[#FBF4DF]">
              {isListening ? `${t.listeningNow} (${t.stopListening})` : t.tapToSpeak}
            </p>
            <p className="text-xs text-[#D6C6AE] mt-0.5">
              {SPEECH_LOCALE[language]}
            </p>
          </div>

          {(!speechSupported || speechError) && (
            <div className="rounded-xl bg-[#3E291C] border border-[#C99A2E]/30 px-3.5 py-2.5 text-xs text-[#F2DFAC]">
              {speechError ?? t.speechUnsupported}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F2DFAC]">
              <Sparkles className="w-3.5 h-3.5 text-[#D8AD46]" />
              <span>{t.demoPhrasesLabel}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {t.demoPhrases.map((phrase) => (
                <button
                  key={phrase.label}
                  type="button"
                  onClick={() => {
                    setTranscript(phrase.text);
                    setSavedEntryId(null);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#3E291C] hover:bg-[#5B3E2B] text-[#FBF4DF] border border-[#C99A2E]/35 transition-colors cursor-pointer text-left"
                >
                  {phrase.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="voice-transcript-input"
              className="block text-xs font-semibold text-[#F2DFAC]"
            >
              {t.typeInsteadLabel}
            </label>
            <textarea
              id="voice-transcript-input"
              rows={3}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={t.typePlaceholder}
              className="w-full rounded-xl bg-[#1D110A] border border-[#C99A2E]/40 px-3.5 py-3 text-base text-white placeholder:text-[#9E8673] focus:outline-none focus:ring-2 focus:ring-[#D8AD46]"
            />
            {parseMutation.error && (
              <p className="text-xs text-[#F9E6E8] bg-[#7A1F28] rounded-lg px-3 py-2">
                {parseMutation.error.message}
              </p>
            )}
            <button
              type="button"
              disabled={!transcript.trim() || parseMutation.isPending}
              onClick={() => parseMutation.mutate(transcript.trim())}
              className="w-full py-3.5 px-4 rounded-xl bg-[#24614B] hover:bg-[#1C4D3B] disabled:opacity-45 text-white font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{parseMutation.isPending ? t.parsingText : t.parseButton}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border-2 border-[#C99A2E] p-5 shadow-md space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7A5912]">
              {t.readbackTitle}
            </span>
            <button
              type="button"
              onClick={() => handleReadAloud(parsed.readback_text)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FBF4DF] text-[#7A5912] text-xs font-semibold border border-[#C99A2E]/40 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>{t.readAloudBtn}</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#2B1B12] text-white p-4">
            <p className="text-xl font-bold leading-snug">{parsed.readback_text}</p>
          </div>

          {parsed.needs_clarification && parsed.clarification_question && (
            <div className="rounded-xl bg-[#FCEFD8] border border-[#B36217]/30 p-3 text-sm font-semibold text-[#9A5211]">
              {parsed.clarification_question}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DAC8] p-3">
              <p className="text-xs text-[#6B4F3A]">{t.draftTypeLabel}</p>
              <div className="mt-1">
                <EntryTypeBadge type={parsed.draft.type} />
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DAC8] p-3">
              <p className="text-xs text-[#6B4F3A]">
                {t.draftWeightLabel} ({parsed.draft.purity ?? '22K'})
              </p>
              <p className="text-lg font-bold text-[#2B1B12] tabular-nums mt-0.5">
                {formatGrams(parsed.draft.gold_weight_mg)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="voice-order-select"
              className="block text-xs font-semibold text-[#5B3E2B]"
            >
              {t.draftOrderLabel} ({t.confidenceLabel}: {Math.round(parsed.confidence * 100)}%)
            </label>
            <select
              id="voice-order-select"
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="w-full rounded-xl border border-[#D6C6AE] bg-[#FAF7F2] px-3 py-2.5 text-sm font-medium text-[#2B1B12]"
            >
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.customer_label} — {o.item}
                </option>
              ))}
            </select>
            {matchedOrder && (
              <p className="text-xs text-[#6B4F3A]">
                {t.draftNoteLabel}: “{parsed.draft.note}”
              </p>
            )}
          </div>

          {confirmMutation.error && (
            <p className="text-xs text-[#7A1F28] bg-[#F9E6E8] rounded-lg px-3 py-2">
              {confirmMutation.error.message}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={handleReset}
              disabled={confirmMutation.isPending}
              className="py-4 px-4 rounded-xl bg-[#F3ECE1] hover:bg-[#E5DAC8] text-[#2B1B12] font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>{t.sayAgainBtn}</span>
            </button>
            <button
              type="button"
              disabled={
                confirmMutation.isPending ||
                parsed.draft.gold_weight_mg <= 0 ||
                !selectedOrderId
              }
              onClick={() => confirmMutation.mutate()}
              className="py-4 px-4 rounded-xl bg-[#24614B] hover:bg-[#1C4D3B] disabled:opacity-45 text-white font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{t.confirmEntryBtn}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
