import React from 'react';
import { Composition, Folder } from 'remotion';
import { MainComposition, mainCompositionSchema } from './MainComposition';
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
import { CategoriaAManoVideo } from './CategoriaAManoVideo';
import {
  CategoriaDigitalVideo,
  DIGITAL_SCENE_TIMING,
} from './CategoriaDigitalVideo';
import {
  CategoriaIAVideo,
  IA_SCENE_TIMING,
} from './CategoriaIAVideo';

import { PremiacionVideo } from './PremiacionVideo';
import {
  PREMIACION_FPS,
  PREMIACION_TOTAL_FRAMES,
} from './config/premiacionVoiceTiming';
import {
  FlipItCamverVideo,
  FLIP_IT_FPS,
  FLIP_IT_TOTAL_FRAMES,
} from './FlipItCamverVideo';
import {
  InstructivoVideo,
  INSTRUCTIVO_FPS,
  INSTRUCTIVO_TOTAL_FRAMES,
} from './InstructivoVideo';
import {
  VotacionesVideo,
  VOTACIONES_FPS,
  VOTACIONES_TOTAL_FRAMES,
} from './VotacionesVideo';
import {
  InvitacionCamverVideo,
  INVITACION_FPS,
  INVITACION_TOTAL_FRAMES,
} from './InvitacionCamverVideo';
import {
  Willy3dAgradecimientoVideo,
  WILLY3D_FPS,
  WILLY3D_TOTAL_FRAMES,
} from './Willy3dAgradecimientoVideo';
import {
  Camver2027WillyAbonosVideo,
  CAMVER_ABONOS_FPS,
  CAMVER_ABONOS_TOTAL_FRAMES,
} from './camver2027/Camver2027WillyAbonosVideo';
import { BusMasterVideo } from './bus/MasterVideo';
import {
  SCENE_DURATIONS,
  VIDEO_16X9_HEIGHT,
  VIDEO_16X9_WIDTH,
  VIDEO_DURATION_FRAMES,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from './bus/config/projectConfig';
import { Scene01_GridIntro } from './bus/scenes/Scene01_GridIntro';
import { Scene02_TopDownPass } from './bus/scenes/Scene02_TopDownPass';
import { Scene03_FrontReveal } from './bus/scenes/Scene03_FrontReveal';
import { Scene04_RouteMap } from './bus/scenes/Scene04_RouteMap';
import { Scene05_Outro } from './bus/scenes/Scene05_Outro';
import { EndiraMasterVideo } from './endira/EndiraMasterVideo';
import {
  ENDIRA_FLAGS,
  ENDIRA_HEIGHT_16X9,
  ENDIRA_HEIGHT_9X16,
  ENDIRA_WIDTH_16X9,
  ENDIRA_WIDTH_9X16,
} from './endira/config/endiraConfig';
import {
  ENDIRA_CORE_TOTAL_FRAMES,
  ENDIRA_FPS,
  ENDIRA_MAPA_RUTA_FRAMES,
  ENDIRA_OUTRO_FRAMES,
  ENDIRA_SCENE_TIMING,
  ENDIRA_TOTAL_FRAMES,
} from './endira/config/endiraVoiceTiming';
import { Scene01_QuienesSomos } from './endira/scenes/Scene01_QuienesSomos';
import { Scene02_LosScouts } from './endira/scenes/Scene02_LosScouts';
import { Scene03_DeQueGrupo } from './endira/scenes/Scene03_DeQueGrupo';
import { Scene04_SantaIsabel } from './endira/scenes/Scene04_SantaIsabel';
import { Scene05_DondeVamos } from './endira/scenes/Scene05_DondeVamos';
import { Scene06_AlEndira } from './endira/scenes/Scene06_AlEndira';
import { Scene07_MapaRuta } from './endira/scenes/Scene07_MapaRuta';
import { Scene07_Outro as EndiraScene07_Outro } from './endira/scenes/Scene07_Outro';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="CAMVER2027-Video01-Willy-Abonos">
        <Composition
          id="Camver2027WillyAbonos9x16"
          component={Camver2027WillyAbonosVideo}
          durationInFrames={CAMVER_ABONOS_TOTAL_FRAMES}
          fps={CAMVER_ABONOS_FPS}
          width={1080}
          height={1920}
          defaultProps={{ enableMusic: true }}
        />
        <Composition
          id="Camver2027WillyAbonos1x1"
          component={Camver2027WillyAbonosVideo}
          durationInFrames={CAMVER_ABONOS_TOTAL_FRAMES}
          fps={CAMVER_ABONOS_FPS}
          width={1080}
          height={1080}
          defaultProps={{ enableMusic: true }}
        />
      </Folder>

      <Folder name="Willy3D-Agradecimiento-CAMVER2027">
        <Composition
          id="Willy3dAgradecimiento9x16"
          component={Willy3dAgradecimientoVideo}
          durationInFrames={WILLY3D_TOTAL_FRAMES}
          fps={WILLY3D_FPS}
          width={1080}
          height={1920}
          defaultProps={{ enableMusic: true }}
        />
        <Composition
          id="Willy3dAgradecimiento1x1"
          component={Willy3dAgradecimientoVideo}
          durationInFrames={WILLY3D_TOTAL_FRAMES}
          fps={WILLY3D_FPS}
          width={1080}
          height={1080}
          defaultProps={{ enableMusic: true }}
        />
      </Folder>

      <Folder name="InvitacionVotaciones-CAMVER2027">
        <Composition
          id="InvitacionCamver1x1"
          component={InvitacionCamverVideo}
          durationInFrames={INVITACION_TOTAL_FRAMES}
          fps={INVITACION_FPS}
          width={1080}
          height={1080}
          defaultProps={{ enableMusic: true }}
        />
        <Composition
          id="InvitacionCamver9x16"
          component={InvitacionCamverVideo}
          durationInFrames={INVITACION_TOTAL_FRAMES}
          fps={INVITACION_FPS}
          width={1080}
          height={1920}
          defaultProps={{ enableMusic: true }}
        />
      </Folder>

      <Folder name="EndiraScout-9x16">
        <Composition
          id="EndiraMasterVideo"
          component={EndiraMasterVideo}
          durationInFrames={
            ENDIRA_FLAGS.includeOutro ? ENDIRA_TOTAL_FRAMES : ENDIRA_CORE_TOTAL_FRAMES
          }
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_9X16}
          height={ENDIRA_HEIGHT_9X16}
        />
        <Composition
          id="EndiraScene01"
          component={Scene01_QuienesSomos}
          durationInFrames={ENDIRA_SCENE_TIMING.s1.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_9X16}
          height={ENDIRA_HEIGHT_9X16}
        />
        <Composition
          id="EndiraScene02"
          component={Scene02_LosScouts}
          durationInFrames={ENDIRA_SCENE_TIMING.s2.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_9X16}
          height={ENDIRA_HEIGHT_9X16}
        />
        <Composition
          id="EndiraScene03"
          component={Scene03_DeQueGrupo}
          durationInFrames={ENDIRA_SCENE_TIMING.s3.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_9X16}
          height={ENDIRA_HEIGHT_9X16}
        />
        <Composition
          id="EndiraScene04"
          component={Scene04_SantaIsabel}
          durationInFrames={ENDIRA_SCENE_TIMING.s4.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_9X16}
          height={ENDIRA_HEIGHT_9X16}
        />
        <Composition
          id="EndiraScene05"
          component={Scene05_DondeVamos}
          durationInFrames={ENDIRA_SCENE_TIMING.s5.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_9X16}
          height={ENDIRA_HEIGHT_9X16}
        />
        <Composition
          id="EndiraScene06"
          component={Scene06_AlEndira}
          durationInFrames={ENDIRA_SCENE_TIMING.s6.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_9X16}
          height={ENDIRA_HEIGHT_9X16}
        />
        <Composition
          id="EndiraMapaRuta"
          component={Scene07_MapaRuta}
          durationInFrames={ENDIRA_MAPA_RUTA_FRAMES}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_9X16}
          height={ENDIRA_HEIGHT_9X16}
          defaultProps={{
            standaloneAudio: true,
            withIntroIris: true,
          }}
        />
        <Composition
          id="EndiraScene07-OutroGuardada"
          component={EndiraScene07_Outro}
          durationInFrames={ENDIRA_OUTRO_FRAMES}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_9X16}
          height={ENDIRA_HEIGHT_9X16}
          defaultProps={{
            standaloneAudio: true,
          }}
        />
      </Folder>

      <Folder name="EndiraScout-16x9">
        <Composition
          id="EndiraMasterVideo16x9"
          component={EndiraMasterVideo}
          durationInFrames={
            ENDIRA_FLAGS.includeOutro ? ENDIRA_TOTAL_FRAMES : ENDIRA_CORE_TOTAL_FRAMES
          }
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_16X9}
          height={ENDIRA_HEIGHT_16X9}
        />
        <Composition
          id="EndiraScene01-16x9"
          component={Scene01_QuienesSomos}
          durationInFrames={ENDIRA_SCENE_TIMING.s1.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_16X9}
          height={ENDIRA_HEIGHT_16X9}
        />
        <Composition
          id="EndiraScene02-16x9"
          component={Scene02_LosScouts}
          durationInFrames={ENDIRA_SCENE_TIMING.s2.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_16X9}
          height={ENDIRA_HEIGHT_16X9}
        />
        <Composition
          id="EndiraScene03-16x9"
          component={Scene03_DeQueGrupo}
          durationInFrames={ENDIRA_SCENE_TIMING.s3.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_16X9}
          height={ENDIRA_HEIGHT_16X9}
        />
        <Composition
          id="EndiraScene04-16x9"
          component={Scene04_SantaIsabel}
          durationInFrames={ENDIRA_SCENE_TIMING.s4.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_16X9}
          height={ENDIRA_HEIGHT_16X9}
        />
        <Composition
          id="EndiraScene05-16x9"
          component={Scene05_DondeVamos}
          durationInFrames={ENDIRA_SCENE_TIMING.s5.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_16X9}
          height={ENDIRA_HEIGHT_16X9}
        />
        <Composition
          id="EndiraScene06-16x9"
          component={Scene06_AlEndira}
          durationInFrames={ENDIRA_SCENE_TIMING.s6.dur}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_16X9}
          height={ENDIRA_HEIGHT_16X9}
        />
        <Composition
          id="EndiraMapaRuta-16x9"
          component={Scene07_MapaRuta}
          durationInFrames={ENDIRA_MAPA_RUTA_FRAMES}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_16X9}
          height={ENDIRA_HEIGHT_16X9}
          defaultProps={{
            standaloneAudio: true,
            withIntroIris: true,
          }}
        />
        <Composition
          id="EndiraScene07-OutroGuardada-16x9"
          component={EndiraScene07_Outro}
          durationInFrames={ENDIRA_OUTRO_FRAMES}
          fps={ENDIRA_FPS}
          width={ENDIRA_WIDTH_16X9}
          height={ENDIRA_HEIGHT_16X9}
          defaultProps={{
            standaloneAudio: true,
          }}
        />
      </Folder>

      <Folder name="BusScout-9x16">
        <Composition
          id="BusMasterVideo"
          component={BusMasterVideo}
          durationInFrames={VIDEO_DURATION_FRAMES}
          fps={VIDEO_FPS}
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
        />
        <Composition
          id="BusScene01"
          component={Scene01_GridIntro}
          durationInFrames={SCENE_DURATIONS.s1}
          fps={VIDEO_FPS}
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
        />
        <Composition
          id="BusScene02"
          component={Scene02_TopDownPass}
          durationInFrames={SCENE_DURATIONS.s2}
          fps={VIDEO_FPS}
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
        />
        <Composition
          id="BusScene03"
          component={Scene03_FrontReveal}
          durationInFrames={SCENE_DURATIONS.s3}
          fps={VIDEO_FPS}
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
        />
        <Composition
          id="BusScene04"
          component={Scene04_RouteMap}
          durationInFrames={SCENE_DURATIONS.s4}
          fps={VIDEO_FPS}
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
        />
        <Composition
          id="BusScene05"
          component={Scene05_Outro}
          durationInFrames={SCENE_DURATIONS.s5}
          fps={VIDEO_FPS}
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
        />
      </Folder>

      <Folder name="BusScout-16x9">
        <Composition
          id="BusMasterVideo16x9"
          component={BusMasterVideo}
          durationInFrames={VIDEO_DURATION_FRAMES}
          fps={VIDEO_FPS}
          width={VIDEO_16X9_WIDTH}
          height={VIDEO_16X9_HEIGHT}
        />
        <Composition
          id="BusScene01-16x9"
          component={Scene01_GridIntro}
          durationInFrames={SCENE_DURATIONS.s1}
          fps={VIDEO_FPS}
          width={VIDEO_16X9_WIDTH}
          height={VIDEO_16X9_HEIGHT}
        />
        <Composition
          id="BusScene02-16x9"
          component={Scene02_TopDownPass}
          durationInFrames={SCENE_DURATIONS.s2}
          fps={VIDEO_FPS}
          width={VIDEO_16X9_WIDTH}
          height={VIDEO_16X9_HEIGHT}
        />
        <Composition
          id="BusScene03-16x9"
          component={Scene03_FrontReveal}
          durationInFrames={SCENE_DURATIONS.s3}
          fps={VIDEO_FPS}
          width={VIDEO_16X9_WIDTH}
          height={VIDEO_16X9_HEIGHT}
        />
        <Composition
          id="BusScene04-16x9"
          component={Scene04_RouteMap}
          durationInFrames={SCENE_DURATIONS.s4}
          fps={VIDEO_FPS}
          width={VIDEO_16X9_WIDTH}
          height={VIDEO_16X9_HEIGHT}
        />
        <Composition
          id="BusScene05-16x9"
          component={Scene05_Outro}
          durationInFrames={SCENE_DURATIONS.s5}
          fps={VIDEO_FPS}
          width={VIDEO_16X9_WIDTH}
          height={VIDEO_16X9_HEIGHT}
        />
      </Folder>

      {/* VOTACIONES CAMVER 2027 (ENFOQUE EN FLUJO DE VOTACIÓN) - 16:9 Full HD */}
      <Composition
        id="Votaciones16x9"
        component={VotacionesVideo}
        durationInFrames={VOTACIONES_TOTAL_FRAMES}
        fps={VOTACIONES_FPS}
        width={1920}
        height={1080}
        defaultProps={{
          enableMusic: true,
        }}
      />
      {/* VOTACIONES CAMVER 2027 (ENFOQUE EN FLUJO DE VOTACIÓN) - 9:16 Vertical */}
      <Composition
        id="Votaciones9x16"
        component={VotacionesVideo}
        durationInFrames={VOTACIONES_TOTAL_FRAMES}
        fps={VOTACIONES_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          enableMusic: true,
        }}
      />

      {/* INSTRUCTIVO OFICIAL (ENVÍO DE INSIGNIAS + CÓMO VOTAR) - 16:9 Full HD */}
      <Composition
        id="Instructivo16x9"
        component={InstructivoVideo}
        durationInFrames={INSTRUCTIVO_TOTAL_FRAMES}
        fps={INSTRUCTIVO_FPS}
        width={1920}
        height={1080}
      />
      {/* INSTRUCTIVO OFICIAL (ENVÍO DE INSIGNIAS + CÓMO VOTAR) - 9:16 Vertical */}
      <Composition
        id="Instructivo9x16"
        component={InstructivoVideo}
        durationInFrames={INSTRUCTIVO_TOTAL_FRAMES}
        fps={INSTRUCTIVO_FPS}
        width={1080}
        height={1920}
      />
      {/* SISTEMA CINÉTICO "FLIP IT" CAMVER 2027 - 16:9 Full HD (28s = 840 frames @ 30fps) */}
      <Composition
        id="FlipItCamver16x9"
        component={FlipItCamverVideo}
        durationInFrames={FLIP_IT_TOTAL_FRAMES}
        fps={FLIP_IT_FPS}
        width={1920}
        height={1080}
      />
      {/* SISTEMA CINÉTICO "FLIP IT" CAMVER 2027 - 9:16 Vertical (28s = 840 frames @ 30fps) */}
      <Composition
        id="FlipItCamver9x16"
        component={FlipItCamverVideo}
        durationInFrames={FLIP_IT_TOTAL_FRAMES}
        fps={FLIP_IT_FPS}
        width={1080}
        height={1920}
      />
      {/* PREMIACIÓN CAMVER 2027 - 16:9 Full HD */}
      <Composition
        id="Premiacion16x9"
        component={PremiacionVideo}
        durationInFrames={PREMIACION_TOTAL_FRAMES}
        fps={PREMIACION_FPS}
        width={1920}
        height={1080}
      />
      {/* PREMIACIÓN CAMVER 2027 - 9:16 Vertical (Reels / Shorts / TikTok) */}
      <Composition
        id="Premiacion9x16"
        component={PremiacionVideo}
        durationInFrames={PREMIACION_TOTAL_FRAMES}
        fps={PREMIACION_FPS}
        width={1080}
        height={1920}
      />
      {/* CATEGORÍA "INTELIGENCIA ARTIFICIAL (SANTABOT)" - 16:9 Full HD (55.67s = 1670 frames @ 30fps) */}
      <Composition
        id="CategoriaIA16x9"
        component={CategoriaIAVideo}
        durationInFrames={IA_SCENE_TIMING.TOTAL_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />

      {/* CATEGORÍA "INTELIGENCIA ARTIFICIAL (SANTABOT)" - 9:16 Vertical Reels/TikTok (55.67s = 1670 frames @ 30fps) */}
      <Composition
        id="CategoriaIA9x16"
        component={CategoriaIAVideo}
        durationInFrames={IA_SCENE_TIMING.TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* CATEGORÍA "DISEÑO DIGITAL" - 16:9 Full HD (43.33s = 1300 frames @ 30fps) */}
      <Composition
        id="CategoriaDigital16x9"
        component={CategoriaDigitalVideo}
        durationInFrames={DIGITAL_SCENE_TIMING.TOTAL_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />

      {/* CATEGORÍA "DISEÑO DIGITAL" - 9:16 Vertical Reels/TikTok (43.33s = 1300 frames @ 30fps) */}
      <Composition
        id="CategoriaDigital9x16"
        component={CategoriaDigitalVideo}
        durationInFrames={DIGITAL_SCENE_TIMING.TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* CATEGORÍA "A MANO" - 16:9 Full HD (37.67s = 1130 frames @ 30fps) */}
      <Composition
        id="CategoriaAMano16x9"
        component={CategoriaAManoVideo}
        durationInFrames={1130}
        fps={30}
        width={1920}
        height={1080}
      />

      {/* CATEGORÍA "A MANO" - 9:16 Vertical Reels/TikTok (37.67s = 1130 frames @ 30fps) */}
      <Composition
        id="CategoriaAMano9x16"
        component={CategoriaAManoVideo}
        durationInFrames={1130}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* 16:9 Full HD Master Composition (1920x1080, 30 FPS, 750 frames = 25.0s) */}
      <Composition
        id="Camver2027StompOpener"
        component={MainComposition}
        schema={mainCompositionSchema}
        durationInFrames={750}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          showBeatDebugger: false,
          enableAudio: true,
        }}
      />

      {/* 9:16 Social Media Vertical Master Composition (Reels / TikTok / Shorts - 1080x1920, 750 frames = 25.0s) */}
      <Composition
        id="Camver2027StompOpenerVertical"
        component={MainComposition}
        schema={mainCompositionSchema}
        durationInFrames={750}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          showBeatDebugger: false,
          enableAudio: true,
        }}
      />

      {/* Individual Scenes in 16:9 for Surgical Studio Editing */}
      <Folder name="Scenes-16x9">
        <Composition
          id="Scene01-Intro"
          component={Scene01_Intro}
          durationInFrames={48}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene02-Disena"
          component={Scene02_Disena}
          durationInFrames={36}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene03-Insignia25D"
          component={Scene03_Insignia25D}
          durationInFrames={48}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene04-TuHistoria"
          component={Scene04_TuHistoria}
          durationInFrames={30}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene05-ConcursoOficial"
          component={Scene05_ConcursoOficial}
          durationInFrames={54}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene06-CincoColores"
          component={Scene06_CincoColores}
          durationInFrames={60}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene07-ManoDigital"
          component={Scene07_ManoDigital}
          durationInFrames={48}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene08-Categorias"
          component={Scene08_Categorias}
          durationInFrames={72}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene09-GaleriaHistorica"
          component={Scene09_GaleriaHistorica}
          durationInFrames={90}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene10-VotacionFecha"
          component={Scene10_VotacionFecha}
          durationInFrames={84}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene11-HazQueSuceda"
          component={Scene11_HazQueSuceda}
          durationInFrames={84}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Scene12-OutroCTA"
          component={Scene12_OutroCTA}
          durationInFrames={96}
          fps={30}
          width={1920}
          height={1080}
        />
      </Folder>

      {/* Individual Scenes in 9:16 for Social Media Editing */}
      <Folder name="Scenes-9x16">
        <Composition
          id="Scene01-Intro-9x16"
          component={Scene01_Intro}
          durationInFrames={48}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene02-Disena-9x16"
          component={Scene02_Disena}
          durationInFrames={36}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene03-Insignia25D-9x16"
          component={Scene03_Insignia25D}
          durationInFrames={48}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene04-TuHistoria-9x16"
          component={Scene04_TuHistoria}
          durationInFrames={30}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene05-ConcursoOficial-9x16"
          component={Scene05_ConcursoOficial}
          durationInFrames={54}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene06-CincoColores-9x16"
          component={Scene06_CincoColores}
          durationInFrames={60}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene07-ManoDigital-9x16"
          component={Scene07_ManoDigital}
          durationInFrames={48}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene08-Categorias-9x16"
          component={Scene08_Categorias}
          durationInFrames={72}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene09-GaleriaHistorica-9x16"
          component={Scene09_GaleriaHistorica}
          durationInFrames={90}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene10-VotacionFecha-9x16"
          component={Scene10_VotacionFecha}
          durationInFrames={84}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene11-HazQueSuceda-9x16"
          component={Scene11_HazQueSuceda}
          durationInFrames={84}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Scene12-OutroCTA-9x16"
          component={Scene12_OutroCTA}
          durationInFrames={96}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
    </>
  );
};

