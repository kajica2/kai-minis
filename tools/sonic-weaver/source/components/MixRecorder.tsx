import React, { useEffect, useRef, useState } from 'react';

type Capture = { stream: MediaStream; release: () => void };
type Take = { url: string; filename: string; elapsed: number; bytes: number; type: string };
type Phase = 'idle' | 'starting' | 'recording' | 'stopping';
type Run = { capture: Capture; recorder: MediaRecorder; chunks: Blob[]; started: number; timer: number | null; stoppedAt?: number; };

const FORMATS = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
function extensionFor(type: string) {
    const container = type.toLowerCase().split(';')[0].trim();
    return ({ 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg' } as Record<string, string>)[container];
}
function makeRecorder(stream: MediaStream) {
    for (const mimeType of FORMATS) {
        if (!MediaRecorder.isTypeSupported?.(mimeType)) continue;
        try { return new MediaRecorder(stream, { mimeType }); } catch { /* try the next supported format */ }
    }
    return new MediaRecorder(stream);
}
function clock(seconds: number) {
    const value = Math.floor(seconds);
    return Math.floor(value / 60).toString().padStart(2, '0') + ':' + (value % 60).toString().padStart(2, '0');
}
function dispose(run: Run) {
    if (run.timer !== null) window.clearInterval(run.timer);
    run.recorder.ondataavailable = null;
    run.recorder.onstop = null;
    run.recorder.onerror = null;
    try { if (run.recorder.state !== 'inactive') run.recorder.stop(); } catch { /* already stopped */ }
    run.capture.release();
}

export function MixRecorder({ captureMix, hasPlayingSound }: {
    captureMix: () => Promise<Capture>; hasPlayingSound: boolean;
}) {
    const [phase, setPhase] = useState<Phase>('idle');
    const [elapsed, setElapsed] = useState(0);
    const [take, setTake] = useState<Take | null>(null);
    const [error, setError] = useState('');
    const preview = useRef<HTMLAudioElement>(null);
    const current = useRef<Run | null>(null);
    const busy = useRef(false);
    const mounted = useRef(false);
    const takeUrl = useRef<string | null>(null);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            if (current.current) dispose(current.current);
            current.current = null;
            busy.current = false;
            if (takeUrl.current) URL.revokeObjectURL(takeUrl.current);
            takeUrl.current = null;
        };
    }, []);

    const fail = (message: string, run?: Run) => {
        if (run && current.current !== run) return;
        if (run) dispose(run);
        current.current = null;
        busy.current = false;
        if (!mounted.current) return;
        setPhase('idle'); setError(message);
    };

    const start = async () => {
        if (busy.current || !hasPlayingSound) return;
        if (typeof MediaRecorder === 'undefined') {
            setError('This browser cannot record internal audio. Try a current Chromium, Firefox or Safari browser.');
            return;
        }
        busy.current = true;
        preview.current?.pause();
        setPhase('starting'); setElapsed(0); setError('');
        let capture: Capture | undefined;
        try {
            capture = await captureMix();
            if (!mounted.current) { capture.release(); return; }
            const recorder = makeRecorder(capture.stream);
            const run: Run = { capture, recorder, chunks: [], started: performance.now(), timer: null };
            current.current = run;
            recorder.ondataavailable = event => { if (event.data.size > 0) run.chunks.push(event.data); };
            recorder.onerror = () => fail('Recording stopped unexpectedly. Try a shorter take or another browser.', run);
            recorder.onstop = () => {
                if (current.current !== run) return;
                const seconds = Math.max(0, ((run.stoppedAt ?? performance.now()) - run.started) / 1000);
                const type = recorder.mimeType || run.chunks.find(chunk => chunk.type)?.type || '';
                const extension = extensionFor(type);
                const blob = new Blob(run.chunks, { type });
                dispose(run);
                current.current = null; busy.current = false;
                if (!mounted.current) return;
                setPhase('idle'); setElapsed(seconds);
                if (!extension || blob.size === 0) {
                    setError('The browser did not produce a usable known audio format. Your previous take is still available.');
                    return;
                }
                const url = URL.createObjectURL(blob);
                preview.current?.pause();
                if (takeUrl.current) URL.revokeObjectURL(takeUrl.current);
                takeUrl.current = url;
                setTake({ url, filename: 'sonic-weaver-' + new Date().toISOString().replace(/[:.]/g, '-') + '.' + extension, elapsed: seconds, bytes: blob.size, type });
            };
            recorder.start(1000);
            run.started = performance.now();
            run.timer = window.setInterval(() => setElapsed((performance.now() - run.started) / 1000), 250);
            setPhase('recording');
        } catch {
            const run = current.current;
            if (!run) capture?.release();
            fail('Could not start recording. Enable a sound layer and try again in a supported browser.', run ?? undefined);
        }
    };

    const stop = () => {
        const run = current.current;
        if (!run || run.recorder.state !== 'recording') return;
        run.stoppedAt = performance.now();
        if (run.timer !== null) window.clearInterval(run.timer);
        run.timer = null;
        setPhase('stopping');
        try { run.recorder.stop(); } catch { fail('Could not finish that recording; please try another take.', run); }
    };

    const supported = typeof MediaRecorder !== 'undefined';
    return (
        <section aria-labelledby="record-mix-title" className="bg-gray-800/50 backdrop-blur-sm p-4 sm:p-6 rounded-2xl shadow-lg border border-gray-700 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 id="record-mix-title" className="text-lg font-bold text-white">Record soundscape</h2>
                    <p className="text-sm text-gray-300 mt-1">Capture the live mix of your sound layers, entirely on this device. No microphone or upload.</p>
                </div>
                <span aria-label="Recording elapsed time" className="font-mono text-teal-300 tabular-nums text-xl">{clock(elapsed)}</span>
            </div>
            <div className="flex flex-wrap gap-3">
                <button type="button" onClick={start} disabled={!supported || !hasPlayingSound || phase !== 'idle'} className="min-h-11 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-teal-300 rounded-md px-4 py-3 text-white font-semibold">Record soundscape</button>
                <button type="button" onClick={stop} disabled={phase !== 'recording'} className="min-h-11 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-red-300 rounded-md px-4 py-3 text-white font-semibold">Stop recording</button>
            </div>
            <p role="status" className="text-sm text-gray-300">{phase === 'recording' ? 'Recording the live mix…' : phase === 'starting' ? 'Starting audio capture…' : phase === 'stopping' ? 'Finishing audio file…' : !supported ? 'Recording is not available in this browser.' : hasPlayingSound ? 'Ready to record. Stop when your take is finished.' : 'Play at least one sound layer to enable recording.'}</p>
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            {take && <div className="space-y-3 pt-2 border-t border-gray-700">
                <h3 className="font-semibold text-white">Last take · {clock(take.elapsed)}</h3>
                <p className="text-xs text-gray-300">{take.type.split(';')[0]} · {Math.max(1, Math.round(take.bytes / 1024))} KB. Pause your live sound layers before previewing if you want to hear the recording alone.</p>
                <audio ref={preview} src={take.url} controls preload="metadata" aria-label="Preview recorded soundscape" className="w-full max-w-full" />
                <a href={take.url} download={take.filename} className="inline-block min-h-11 rounded-md border border-teal-500 px-4 py-3 text-teal-200 hover:bg-teal-900 focus-visible:ring-2 focus-visible:ring-teal-300">Download recording</a>
                <p className="text-xs text-gray-300">Download before leaving this page or replacing your take.</p>
            </div>}
        </section>
    );
}
