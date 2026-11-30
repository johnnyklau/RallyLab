import type { UiTokens } from '../../constants';

interface Props {
  ui: UiTokens;
  isEditMode: boolean;
  onToggleMode: () => void;
  onRecenter: () => void;
}

export default function ModeRow({ ui, isEditMode, onToggleMode, onRecenter }: Props) {
  return (
    <div style={{ position: 'absolute', top: ui.safeTop, right: ui.safeRight, display: 'flex', gap: 10, zIndex: 3 }}>
      <div
        onClick={onToggleMode}
        style={{
          padding: `${ui.btnPadV}px ${ui.btnPadH}px`,
          borderRadius: 999,
          cursor: 'pointer',
          background: isEditMode ? 'rgba(255,183,71,0.18)' : 'rgba(255,255,255,0.06)',
          border: `1px solid ${isEditMode ? 'rgba(255,183,71,0.55)' : 'rgba(255,255,255,0.16)'}`,
          fontSize: ui.btnFont,
          fontWeight: 700,
          letterSpacing: '0.04em',
          color: isEditMode ? '#ffb347' : 'rgba(255,255,255,0.8)',
        }}
      >
        {isEditMode ? 'Editing' : 'Viewing'}
      </div>
      <div
        onClick={onRecenter}
        style={{
          padding: `${ui.btnPadV}px ${ui.btnPadH}px`,
          borderRadius: 999,
          cursor: 'pointer',
          background: 'rgba(255,255,255,0.06)',
          border: '1px solid rgba(255,255,255,0.16)',
          fontSize: ui.btnFont,
          fontWeight: 600,
          color: 'rgba(255,255,255,0.75)',
        }}
      >
        Recenter
      </div>
    </div>
  );
}
