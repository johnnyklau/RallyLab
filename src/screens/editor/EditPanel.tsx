import type { CSSProperties } from 'react';
import type { UiTokens } from '../../constants';

export interface AddRoleOption {
  key: string;
  label: string;
  color: string;
  count: number;
  cap: number;
  disabled: boolean;
  onAdd: () => void;
}

export interface PointChip {
  id: string;
  label: string;
  color: string;
  onRemove: () => void;
}

export interface LinkRow {
  id: string;
  label: string;
  height: number;
  color: string;
  straight: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  onRemove: () => void;
  onToggleStraight: () => void;
  onSliderStart: () => void;
  onSliderInput: (value: number) => void;
  onSliderCommit: () => void;
}

interface Props {
  ui: UiTokens;
  addMenuOpen: boolean;
  onToggleAddMenu: () => void;
  addRoleOptions: AddRoleOption[];
  linkingActive: boolean;
  linkDisabled: boolean;
  onToggleLinkMode: () => void;
  linksMenuOpen: boolean;
  linksCount: number;
  onToggleLinksMenu: () => void;
  pointChips: PointChip[];
  linkRows: LinkRow[];
}

function pill(ui: UiTokens, active: boolean, activeBg: string): CSSProperties {
  return {
    padding: `${ui.btnPadV}px ${ui.btnPadH}px`,
    borderRadius: 999,
    cursor: 'pointer',
    background: active ? activeBg : 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.2)',
    fontSize: ui.btnFont,
    fontWeight: 700,
    color: '#fff',
  };
}

export default function EditPanel({
  ui,
  addMenuOpen,
  onToggleAddMenu,
  addRoleOptions,
  linkingActive,
  linkDisabled,
  onToggleLinkMode,
  linksMenuOpen,
  linksCount,
  onToggleLinksMenu,
  pointChips,
  linkRows,
}: Props) {
  const panelStyle: CSSProperties = ui.isMobile
    ? {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        maxHeight: '58vh',
        overflowY: 'auto',
        padding: `20px ${ui.safeRight} calc(20px + ${ui.safeBottom}) ${ui.safeLeft}`,
        background: 'linear-gradient(0deg, rgba(0,0,0,0.9), rgba(0,0,0,0.15) 88%, rgba(0,0,0,0))',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        boxSizing: 'border-box',
        zIndex: 2,
      }
    : {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        width: 360,
        overflowY: 'auto',
        padding: '100px 24px 24px',
        background: 'linear-gradient(270deg, rgba(0,0,0,0.88), rgba(0,0,0,0.35) 80%, rgba(0,0,0,0.1))',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
        boxSizing: 'border-box',
        zIndex: 2,
      };

  return (
    <div style={panelStyle}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div onClick={onToggleAddMenu} style={pill(ui, addMenuOpen, 'rgba(255,255,255,0.14)')}>
          {addMenuOpen ? '✕ Close' : '+ Add'}
        </div>
        <div
          onClick={linkDisabled ? undefined : onToggleLinkMode}
          style={{
            ...pill(ui, linkingActive, 'rgba(63,200,255,0.2)'),
            cursor: linkDisabled ? 'default' : 'pointer',
            opacity: linkDisabled ? 0.35 : 1,
          }}
        >
          {linkingActive ? 'Cancel Link' : '+ Add Link'}
        </div>
        <div onClick={onToggleLinksMenu} style={pill(ui, linksMenuOpen, 'rgba(255,255,255,0.14)')}>
          {(linksMenuOpen ? '✕ Close' : 'Links') + ' (' + linksCount + ')'}
        </div>
      </div>

      {addMenuOpen && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {addRoleOptions.map((opt) => (
            <div
              key={opt.key}
              onClick={opt.disabled ? undefined : opt.onAdd}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 14px',
                borderRadius: 999,
                cursor: opt.disabled ? 'default' : 'pointer',
                opacity: opt.disabled ? 0.35 : 1,
                pointerEvents: opt.disabled ? 'none' : 'auto',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.16)',
              }}
            >
              <div style={{ width: ui.chipDot, height: ui.chipDot, borderRadius: '50%', background: opt.color }} />
              <div style={{ fontSize: ui.chipFont, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>
                {opt.label} ({opt.count}/{opt.cap})
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div
          style={{
            fontSize: ui.sectionFont,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'rgba(255,255,255,0.45)',
            fontWeight: 600,
          }}
        >
          On Court
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {pointChips.map((chip) => (
            <div
              key={chip.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 8px 8px 12px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.16)',
              }}
            >
              <div style={{ width: ui.chipDot, height: ui.chipDot, borderRadius: '50%', background: chip.color }} />
              <div style={{ fontSize: ui.chipFont, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>{chip.label}</div>
              <div
                onClick={chip.onRemove}
                style={{
                  width: ui.chipDeleteSize,
                  height: ui.chipDeleteSize,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  background: 'rgba(255,255,255,0.1)',
                  fontSize: ui.smallFont,
                  color: 'rgba(255,255,255,0.7)',
                }}
              >
                &#10005;
              </div>
            </div>
          ))}
        </div>
      </div>

      {linksMenuOpen && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {linkRows.map((row) => (
              <div
                key={row.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: ui.sliderRowGap,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  gridColumn: row.expanded ? '1 / -1' : 'auto',
                }}
              >
                <div
                  onClick={row.onToggleExpand}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontSize: ui.smallFont, color: 'rgba(255,255,255,0.4)' }}>{row.expanded ? '▾' : '▸'}</div>
                    <div style={{ fontSize: ui.chipFont, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>{row.label}</div>
                  </div>
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      row.onRemove();
                    }}
                    style={{
                      width: ui.chipDeleteSize,
                      height: ui.chipDeleteSize,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      background: 'rgba(255,255,255,0.1)',
                      fontSize: ui.smallFont,
                      color: 'rgba(255,255,255,0.7)',
                    }}
                  >
                    &#10005;
                  </div>
                </div>
                {row.expanded && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <div
                        onClick={row.onToggleStraight}
                        style={{
                          padding: '5px 11px',
                          borderRadius: 999,
                          cursor: 'pointer',
                          fontSize: ui.smallFont,
                          fontWeight: 600,
                          background: row.straight ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.05)',
                          border: `1px solid ${row.straight ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.15)'}`,
                          color: row.straight ? '#ffffff' : 'rgba(255,255,255,0.5)',
                        }}
                      >
                        Straight
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={3}
                      step={0.05}
                      value={row.height}
                      disabled={row.straight}
                      onPointerDown={row.onSliderStart}
                      onKeyDown={row.onSliderStart}
                      onChange={(e) => row.onSliderInput(parseFloat(e.target.value))}
                      onPointerUp={row.onSliderCommit}
                      onPointerCancel={row.onSliderCommit}
                      onLostPointerCapture={row.onSliderCommit}
                      onKeyUp={row.onSliderCommit}
                      onBlur={row.onSliderCommit}
                      style={{ width: '100%', accentColor: row.color, opacity: row.straight ? 0.35 : 1 }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
