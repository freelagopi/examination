import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import type { ContentBlock, RenderMode } from '../types';

interface QuestionRendererProps {
  questionNumber: number;
  renderMode?: RenderMode;
  questionContent?: ContentBlock[];
  imageUrl?: string;
  zoomLevel?: number;
}

function resolveProtectedUrl(url: string): string {
  if (!url.startsWith('/api')) return url;
  const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/api$/, '');
  const token = sessionStorage.getItem('vvit_token') || '';
  return `${base}${url}${token ? `?token=${token}` : ''}`;
}

export const QuestionRenderer: React.FC<QuestionRendererProps> = ({
  questionNumber,
  renderMode = 'IMAGE_FALLBACK',
  questionContent,
  imageUrl,
  zoomLevel = 1,
}) => {
  const showImageFallback =
    renderMode === 'IMAGE_FALLBACK' || !questionContent || questionContent.length === 0;

  if (showImageFallback && imageUrl) {
    return (
      <img
        src={resolveProtectedUrl(imageUrl)}
        alt={`Question ${questionNumber}`}
        style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }}
        className="max-w-full h-auto"
      />
    );
  }

  return (
    <div className="space-y-3 text-sm text-[#17202E] leading-relaxed overflow-x-auto">
      {questionContent?.map((block, idx) => {
        if (block.type === 'text') {
          return (
            <p key={idx} className="whitespace-pre-wrap">
              {block.value}
            </p>
          );
        }
        if (block.type === 'latex') {
          const html = katex.renderToString(block.value, {
            throwOnError: false,
            displayMode: false,
          });
          return (
            <div
              key={idx}
              className="py-1 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        if (block.type === 'image') {
          return (
            <img
              key={idx}
              src={resolveProtectedUrl(block.value)}
              alt={`Question ${questionNumber} figure`}
              className="max-w-full h-auto border border-[#D5DAE2] rounded p-1"
            />
          );
        }
        if (block.type === 'table') {
          return (
            <pre key={idx} className="text-xs bg-[#F6F7F9] p-2 rounded border border-[#D5DAE2] overflow-x-auto">
              {block.value}
            </pre>
          );
        }
        return null;
      })}
    </div>
  );
};
