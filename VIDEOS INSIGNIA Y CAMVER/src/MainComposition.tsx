import React from 'react';
import { AbsoluteFill, Audio, Series, staticFile } from 'remotion';
import { z } from 'zod';
import { BeatPulseDebugger } from './components/BeatPulseDebugger';
import { COLORS } from './config/theme';
import { Scene01_Intro } from './scenes/Scene01_Intro';
import { Scene02_Disena } from './scenes/Scene02_Disena';
import { Scene03_Insignia25D } from './scenes/Scene03_Insignia25D';
import { Scene04_TuHistoria } from './scenes/Scene04_TuHistoria';
import { Scene05_ConcursoOficial } from './scenes/Scene05_ConcursoOficial';
import { Scene06_CincoColores } from './scenes/Scene06_CincoColores';
import { Scene07_ManoDigital } from './scenes/Scene07_ManoDigital';
import { Scene08_Categorias } from './scenes/Scene08_Categorias';
import { Scene09_GaleriaHistorica } from './scenes/Scene09_GaleriaHistorica';
import { Scene10_VotacionFecha } from './scenes/Scene10_VotacionFecha';
import { Scene11_HazQueSuceda } from './scenes/Scene11_HazQueSuceda';
import { Scene12_OutroCTA } from './scenes/Scene12_OutroCTA';

export const mainCompositionSchema = z.object({
  showBeatDebugger: z.boolean().default(false),
  enableAudio: z.boolean().default(true),
});

export type MainCompositionProps = z.infer<typeof mainCompositionSchema>;

export const MainComposition: React.FC<MainCompositionProps> = ({
  showBeatDebugger = false,
  enableAudio = true,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
      {enableAudio && (
        <Audio
          src={staticFile('assets/audio/comastudio-camver-25s.mp3')}
          volume={1}
        />
      )}

      <Series>
        <Series.Sequence durationInFrames={48} name="01_Intro_CAMVER2027">
          <Scene01_Intro />
        </Series.Sequence>

        <Series.Sequence durationInFrames={36} name="02_Disena_Stomp">
          <Scene02_Disena />
        </Series.Sequence>

        <Series.Sequence durationInFrames={48} name="03_Insignia_25D">
          <Scene03_Insignia25D />
        </Series.Sequence>

        <Series.Sequence durationInFrames={30} name="04_Tu_Historia">
          <Scene04_TuHistoria />
        </Series.Sequence>

        <Series.Sequence durationInFrames={54} name="05_Concurso_Oficial">
          <Scene05_ConcursoOficial />
        </Series.Sequence>

        <Series.Sequence durationInFrames={60} name="06_Cinco_Colores">
          <Scene06_CincoColores />
        </Series.Sequence>

        <Series.Sequence durationInFrames={48} name="07_Mano_Digital">
          <Scene07_ManoDigital />
        </Series.Sequence>

        <Series.Sequence durationInFrames={72} name="08_Categorias_IA">
          <Scene08_Categorias />
        </Series.Sequence>

        <Series.Sequence durationInFrames={90} name="09_Galeria_Historica">
          <Scene09_GaleriaHistorica />
        </Series.Sequence>

        <Series.Sequence durationInFrames={84} name="10_Votacion_Fecha">
          <Scene10_VotacionFecha />
        </Series.Sequence>

        <Series.Sequence durationInFrames={84} name="11_Haz_Que_Suceda">
          <Scene11_HazQueSuceda />
        </Series.Sequence>

        <Series.Sequence durationInFrames={96} name="12_Outro_CTA">
          <Scene12_OutroCTA />
        </Series.Sequence>
      </Series>

      <BeatPulseDebugger enabled={showBeatDebugger} />
    </AbsoluteFill>
  );
};

