import React from 'react';
import { Composition } from 'remotion';
import { AccesoLibreVideo } from './AccesoLibreVideo';
import { ConcursoUrbanoVideo } from './ConcursoUrbanoVideo';
import { InsigniaVideo } from './InsigniaVideo';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* PROPUESTA VISUAL ACCESO LIBRE + GUÍA PARA GRUPO SCOUT (Vertical 9:16 - 16s) */}
      <Composition
        id="AccesoLibreScout"
        component={AccesoLibreVideo}
        durationInFrames={480}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* NUEVO VIDEO URBano HIP-HOP: PRESENTACIÓN CONCURSO DE LA INSIGNIA (Vertical 9:16 - 20s) */}
      <Composition
        id="ConcursoUrbanoStory"
        component={ConcursoUrbanoVideo}
        durationInFrames={600}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          layout: 'vertical',
        }}
      />

      {/* NUEVO VIDEO URBANO HIP-HOP: PRESENTACIÓN CONCURSO DE LA INSIGNIA (Horizontal 16:9 - 20s) */}
      <Composition
        id="ConcursoUrbanoHorizontal"
        component={ConcursoUrbanoVideo}
        durationInFrames={600}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          layout: 'horizontal',
        }}
      />

      {/* Formato Vertical 9:16 Campamento CAMVER 2027 (20 segundos = 600 frames @ 30FPS) */}
      <Composition
        id="InsigniaStory"
        component={InsigniaVideo}
        durationInFrames={600}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          layout: 'vertical',
        }}
      />

      {/* Formato Horizontal 16:9 Campamento CAMVER 2027 (20 segundos = 600 frames @ 30FPS) */}
      <Composition
        id="InsigniaHorizontal"
        component={InsigniaVideo}
        durationInFrames={600}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          layout: 'horizontal',
        }}
      />
    </>
  );
};
