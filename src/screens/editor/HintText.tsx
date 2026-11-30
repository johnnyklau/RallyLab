import type { UiTokens } from '../../constants';

interface Props {
  ui: UiTokens;
  text: string;
}

export default function HintText({ ui, text }: Props) {
  const top = ui.isMobile ? `calc(${ui.safeTop} + 56px)` : '76px';
  return (
    <div
      style={{
        position: 'absolute',
        top,
        right: ui.safeRight,
        fontSize: ui.hintFont,
        color: 'rgba(255,255,255,0.32)',
        pointerEvents: 'none',
        maxWidth: 260,
        textAlign: 'right',
        zIndex: 3, // above the desktop edit sidebar
      }}
    >
      {text}
    </div>
  );
}
