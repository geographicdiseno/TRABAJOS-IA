import React from 'react';
import { Img, staticFile } from 'remotion';

interface CamverPatchProps {
  size?: number; // ancho base
  style?: React.CSSProperties;
}

export const CamverPatch: React.FC<CamverPatchProps> = ({ size = 380, style }) => {
  const height = size * 1.432; // Proporción natural del vector de la insignia (715x1024)

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height,
        filter:
          'drop-shadow(10px 16px 0px #141714) drop-shadow(0 20px 40px rgba(0,0,0,0.55))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
    >
      {/* INSIGNIA GRÁFICA VECTORIAL LIMPIA (SIN FONDO, SIN ESCUDO ARTIFICIAL Y SIN ETIQUETA SOBREPUESTA) */}
      <Img
        src={staticFile('camver/insignia_vector_clean.png')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
        }}
      />
    </div>
  );
};
