import { useState, useCallback, useRef, useEffect } from 'react';
import * as faceapi from '@vladmandic/face-api';

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/** Runs face detection and facial-expression classification locally in the browser. */
export function useEmotionDetection() {
  const [emotions, setEmotions] = useState(null);
  const [isActive, setIsActive] = useState(false);
  const [hasWebcam, setHasWebcam] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [sampleCount, setSampleCount] = useState(0);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const analysisActiveRef = useRef(false);
  const startTokenRef = useRef(0);
  const modelLoadRef = useRef(null);
  const expressionSamplesRef = useRef([]);

  const stopDetection = useCallback(() => {
    startTokenRef.current += 1;
    analysisActiveRef.current = false;
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    videoRef.current = null;
    setEmotions(null);
    setHasWebcam(false);
    setIsActive(false);
    setStatus('idle');
  }, []);

  const runAnalysis = useCallback(async (videoElement, token) => {
    try {
      while (analysisActiveRef.current && token === startTokenRef.current) {
        if (videoElement.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          const result = await faceapi
            .detectSingleFace(videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
            .withFaceExpressions();
          if (token !== startTokenRef.current || !analysisActiveRef.current) break;
          if (result?.expressions) {
            expressionSamplesRef.current.push(result.expressions);
            setEmotions(result.expressions);
            setStatus('ready');
          } else {
            setEmotions(null);
            setStatus('no-face');
          }
        }
        await wait(500);
      }
    } catch (err) {
      if (token !== startTokenRef.current) return;
      analysisActiveRef.current = false;
      setStatus('error');
      setError(err.message || 'Expression analysis failed.');
    }
  }, []);

  const finishEmotionAnalysis = useCallback(() => {
    startTokenRef.current += 1;
    analysisActiveRef.current = false;
    const samples = expressionSamplesRef.current;
    expressionSamplesRef.current = [];
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    videoRef.current = null;
    setHasWebcam(false);
    setIsActive(false);
    setSampleCount(samples.length);
    if (!samples.length) {
      setEmotions(null);
      setStatus('submitted');
      return null;
    }
    const summary = Object.fromEntries(
      Object.keys(samples[0]).map(key => [
        key,
        samples.reduce((total, sample) => total + (sample[key] || 0), 0) / samples.length,
      ])
    );
    setEmotions(summary);
    setStatus('submitted');
    return { expressions: summary, sample_count: samples.length };
  }, []);

  const startDetection = useCallback(async (videoElement) => {
    stopDetection();
    const token = ++startTokenRef.current;
    setError('');
    setStatus('loading');

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error');
      setError('This browser does not support webcam access.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
      });
      if (token !== startTokenRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current = stream;
      videoRef.current = videoElement;
      videoElement.srcObject = stream;
      await videoElement.play();
      setHasWebcam(true);
      setIsActive(true);

      modelLoadRef.current ||= Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
        faceapi.nets.faceExpressionNet.loadFromUri('/models'),
      ]);
      try {
        await modelLoadRef.current;
      } catch (modelError) {
        modelLoadRef.current = null;
        throw new Error('Could not load the expression model. Refresh the page and try again.');
      }
      if (token !== startTokenRef.current) return;

      analysisActiveRef.current = true;
      setSampleCount(0);
      setStatus('no-face');
      void runAnalysis(videoElement, token);
    } catch (err) {
      if (token !== startTokenRef.current) return;
      console.error('Webcam expression analysis failed:', err);
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      videoRef.current = null;
      setHasWebcam(false);
      setIsActive(false);
      setStatus('error');
      setError(err.name === 'NotAllowedError'
        ? 'Allow camera access in your browser to analyze facial expressions.'
        : err.name === 'NotFoundError'
          ? 'No camera was found. Connect a camera and try again.'
          : err.message || 'Could not start facial-expression analysis.');
    }
  }, [runAnalysis, stopDetection]);

  const dominantEmotion = emotions
    ? Object.entries(emotions).reduce((best, [emotion, value]) => value > best.value ? { emotion, value } : best, { emotion: 'neutral', value: 0 })
    : null;

  useEffect(() => () => stopDetection(), [stopDetection]);

  return {
    emotions,
    dominantEmotion,
    confidenceScore: null,
    isActive,
    hasWebcam,
    status,
    error,
    finishEmotionAnalysis,
    sampleCount,
    startDetection,
    stopDetection,
    videoRef,
  };
}

export default useEmotionDetection;
