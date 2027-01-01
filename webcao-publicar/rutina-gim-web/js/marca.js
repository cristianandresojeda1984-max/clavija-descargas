// Rutina Gim (web). Desarrollado por Cristian Ojeda.
// La marca de la app. Para hacer la versión de un gimnasio se cambia solo esto (nombre, color y los logos de img/).
// Esta es la versión genérica, sin gimnasio, la misma de la 1.8 genérica para Android.
export const Marca = {
  GIMNASIO: 'Rutina Gim',
  LOGO: 'img/logo.png',
  /** Color principal: para fondo oscuro y para fondo claro. */
  COLOR: '#C5F25E',
  COLOR_CLARO: '#4D7C0F',
  /** Fondo del logo: la presentación y la credencial usan el mismo, así el logo no se nota recortado. */
  FONDO: '#0D141E',
};

/** El estado del socio en el gimnasio (en esta demo queda fijo; más adelante lo manda el panel). */
export const Socio = {
  estado: 'Activo',
  color() {
    const e = this.estado.trim().toLowerCase();
    return (e === 'activo' || e === 'al día') ? '#3DDC97' : e === 'por vencer' ? '#FFC34D' : '#FF6B6B';
  },
};
