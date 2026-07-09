import type { UiTokens } from '../../constants';

interface Props {
  ui: UiTokens;
  playName: string;
  onBackToLibrary: () => void;
  isEditMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export default function TopBar({ ui, playName, onBackToLibrary, isEditMode, canUndo, canRedo, onUndo, onRedo }: Props) {
  return (
    <div
      style={{
        position: 'absolute',
        top: ui.safeTop,
        left: ui.safeLeft,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        zIndex: 2,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: ui.isMobile ? 'column' : 'row',
          alignItems: ui.isMobile ? 'flex-start' : 'center',
          gap: ui.isMobile ? 6 : 10,
        }}
      >
        <div
          onClick={onBackToLibrary}
          style={{
            padding: `${ui.btnPadV}px ${ui.btnPadH}px`,
            borderRadius: 999,
            cursor: 'pointer',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.16)',
            fontSize: ui.btnFont,
            fontWeight: 600,
            color: 'rgba(255,255,255,0.8)',
            whiteSpace: 'nowrap',
          }}
        >
          &#8592; Library
        </div>
        <div
          style={{
            fontSize: ui.btnFont,
            fontWeight: 600,
            color: 'rgba(255,255,255,0.5)',
            // Mobile stacks the name below the back button so it never
            // competes with the mode/recenter cluster in the opposite top
            // corner, and stays narrow enough to clear the hint text (which
            // right-aligns into the same vertical band); desktop keeps the
            // spec'd inline 200px, where there's no such collision.
            maxWidth: ui.isMobile ? 90 : 200,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {playName}
        </div>
      </div>
      {isEditMode && (
        <div style={{ display: 'flex', gap: 8 }}>
          <div
            onClick={onUndo}
            style={{
              width: ui.iconSize,
              height: ui.iconSize,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              background: canUndo ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.16)',
              fontSize: ui.iconFont,
              color: canUndo ? '#fff' : 'rgba(255,255,255,0.25)',
            }}
          >
            &#8634;
          </div>
          <div
            onClick={onRedo}
            style={{
              width: ui.iconSize,
              height: ui.iconSize,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              background: canRedo ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.16)',
              fontSize: ui.iconFont,
              color: canRedo ? '#fff' : 'rgba(255,255,255,0.25)',
            }}
          >
            &#8635;
          </div>
        </div>
      )}
    </div>
  );
}
