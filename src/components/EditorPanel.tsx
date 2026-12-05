import { useState, type ReactNode } from 'react'
import { FontPicker } from './FontPicker'
import { createTextLayoutPatch, TEXT_LAYOUT_BY_ID } from '../data/textLayoutPresets'
import { getCanvasSize } from '../canvas/getCanvasSize'
import type { BackgroundImageValue, EditorState, SavedLayoutRecord } from '../types'
import { BackgroundImageField } from './BackgroundImageField'
import { BackgroundAppearanceControls } from './BackgroundAppearanceControls'
import { BackgroundPositionControls } from './BackgroundPositionControls'
import { ColorField } from './ColorField'
import { CustomTextBlockControls } from './CustomTextBlockControls'
import { FontSizeSlider } from './FontSizeSlider'
import { SignaturePositionPicker } from './SignaturePositionPicker'
import { SizePresets } from './SizePresets'
import { TextStyleControls } from './TextStyleControls'
import { TextLayoutPresets } from './TextLayoutPresets'
import { SavedLayoutRecords } from './SavedLayoutRecords'

export type TextSection = 'title' | 'body' | 'signature' | 'custom'

function TextAccordion({ label, preview, open, onOpen, children }: {
  label: string; preview: string; open: boolean; onOpen: () => void; children: ReactNode
}) {
  return (
    <details className="text-accordion" open={open}>
      <summary aria-label={`编辑${label}`} onClick={(event) => { event.preventDefault(); onOpen() }}>
        <strong>{label}</strong>
        {!open ? <span title={preview}>{preview}</span> : null}
      </summary>
      <div className="text-accordion-content">{children}</div>
    </details>
  )
}

type EditorPanelProps = {
  activeTextSection: TextSection
  onOpenTextSection: (section: TextSection) => void
  state: EditorState
  backgroundImage: BackgroundImageValue | null
  savedRecords: SavedLayoutRecord[]
  recordName: string
  justSaved: boolean
  onChange: (patch: Partial<EditorState>) => void
  selectedCustomTextId: string | null
  onBackgroundImageChange: (value: BackgroundImageValue | null) => void
  onSelectCustomText: (id: string) => void
  onAddCustomText: () => void
  onUpdateCustomText: (
    id: string,
    patch: Partial<Omit<EditorState['customTextBlocks'][number], 'id'>>,
  ) => void
  onRemoveCustomText: (id: string) => void
  onRecordNameChange: (name: string) => void
  onSaveRecord: (includePhoto: boolean) => Promise<void>
  onExportRecords: () => void
  onImportRecords: (raw: string) => { imported: number; skipped: number }
  onRenameRecord: (id: string, name: string) => void
  onToggleFavoriteRecord: (id: string) => void
  onApplyRecord: (record: SavedLayoutRecord) => void
  onRemoveRecord: (id: string) => void
}

export function EditorPanel({
  activeTextSection,
  onOpenTextSection,
  state,
  backgroundImage,
  savedRecords,
  recordName,
  justSaved,
  onChange,
  selectedCustomTextId,
  onBackgroundImageChange,
  onSelectCustomText,
  onAddCustomText,
  onUpdateCustomText,
  onRemoveCustomText,
  onRecordNameChange,
  onSaveRecord,
  onExportRecords,
  onImportRecords,
  onRenameRecord,
  onToggleFavoriteRecord,
  onApplyRecord,
  onRemoveRecord,
}: EditorPanelProps) {
  const [canvasSection, setCanvasSection] = useState<'size' | 'layout' | 'background' | null>(null)
  const size = getCanvasSize(state)
  const openCanvasSection = (section: Exclude<typeof canvasSection, null>) =>
    setCanvasSection((current) => current === section ? null : section)
  return (
    <>
      <aside className="editor-panel editor-panel--content" aria-label="文字与样式">
        <div className="panel-intro">
          <h2>文字与样式</h2>
          <p>输入文字后，直接调整对应样式</p>
        </div>
        <section
          id="text-settings-title" tabIndex={-1}
          className="settings-section text-edit-section text-edit-section--title"
          aria-label="标题"
        >
          <TextAccordion label="标题" preview={state.title.trim() || '未填写'} open={activeTextSection === 'title'} onOpen={() => onOpenTextSection('title')}>
          <label className="field-control">
            <span className="visually-hidden">标题内容</span>
            <textarea
              aria-label="标题内容"
              rows={2}
              value={state.title}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </label>
          <TextStyleControls
            name="标题"
            text={state.title}
            value={state.titleStyle}
            position={state.titlePosition}
            embedded
            onChange={(titleStyle) => onChange({ titleStyle })}
            onPositionChange={(titlePosition) => onChange({ titlePosition })}
          />
          </TextAccordion>
        </section>
        <section
          id="text-settings-body" tabIndex={-1}
          className="settings-section text-edit-section text-edit-section--body"
          aria-label="正文"
        >
          <TextAccordion label="正文" preview={state.body.trim() || '未填写'} open={activeTextSection === 'body'} onOpen={() => onOpenTextSection('body')}>
          <label className="field-control">
            <span className="visually-hidden">正文内容</span>
            <textarea
              aria-label="正文内容"
              className="body-textarea"
              rows={5}
              value={state.body}
              onChange={(event) => onChange({ body: event.target.value })}
            />
          </label>
          <TextStyleControls
            name="正文"
            text={state.body}
            value={state.bodyStyle}
            position={state.bodyPosition}
            embedded
            onChange={(bodyStyle) => onChange({ bodyStyle })}
            onPositionChange={(bodyPosition) => onChange({ bodyPosition })}
          />
          </TextAccordion>
        </section>
        <section className="settings-section signature-section" id="text-settings-signature" tabIndex={-1} aria-label="署名">
          <TextAccordion label="署名" preview={state.signature.trim() || '未填写'} open={activeTextSection === 'signature'} onOpen={() => onOpenTextSection('signature')}>
          <div className="signature-row">
            <label className="field-control signature-field">
              <span>署名文字</span>
              <textarea
                aria-label="署名文字"
                className="signature-input"
                rows={2}
                placeholder="例如：摄影 / 林野"
                value={state.signature}
                onChange={(event) => onChange({ signature: event.target.value })}
              />
            </label>
            <FontPicker label="署名字体" value={state.signatureFontId} text={state.signature}
              onChange={(signatureFontId) => onChange({ signatureFontId })} />
          </div>
          <div className="signature-size-control">
            <FontSizeSlider
              label="署名字号"
              value={state.signatureFontSize}
              min={12}
              max={2000}
              onChange={(signatureFontSize) => onChange({ signatureFontSize })}
            />
          </div>
          <ColorField
            label="署名颜色"
            value={state.signatureColor}
            onChange={(signatureColor) => onChange({ signatureColor })}
          />
          <details className="advanced-text-settings">
            <summary aria-label="署名更多设置">更多设置</summary>
            <SignaturePositionPicker value={state.signaturePosition}
              onChange={(signaturePosition) => onChange({ signaturePosition, signatureOffset: null })} />
          </details>
          </TextAccordion>
        </section>
        <section className="settings-section" id="text-settings-custom" tabIndex={-1} aria-label="自定义文字">
        <TextAccordion label="自定义文字" preview={`${state.customTextBlocks.length} 个文字块`} open={activeTextSection === 'custom'} onOpen={() => onOpenTextSection('custom')}>
        <CustomTextBlockControls
          blocks={state.customTextBlocks}
          selectedId={selectedCustomTextId}
          onSelect={onSelectCustomText}
          onAdd={onAddCustomText}
          onUpdate={onUpdateCustomText}
          onRemove={onRemoveCustomText}
        />
        </TextAccordion>
        </section>
      </aside>

      <aside className="editor-panel editor-panel--style" aria-label="排版与画布" id="canvas-settings">
        <div className="panel-intro">
          <h2>排版与画布</h2>
        </div>
        <div className="settings-section canvas-setting-row">
          <TextAccordion label="尺寸" preview={`${size.label} · ${size.detail}`} open={canvasSection === 'size'} onOpen={() => openCanvasSection('size')}>
            <SizePresets
              value={state.sizeId}
              customWidth={state.customWidth}
              customHeight={state.customHeight}
              onChange={(sizeId) => onChange({ sizeId })}
              onCustomSizeChange={(customWidth, customHeight) =>
                onChange({ sizeId: 'custom', customWidth, customHeight })
              }
            />
          </TextAccordion>
        </div>
        <div className="settings-section canvas-setting-row">
          <TextAccordion label="模板" preview={TEXT_LAYOUT_BY_ID.get(state.textLayoutId)?.label ?? '自定义排版'} open={canvasSection === 'layout'} onOpen={() => openCanvasSection('layout')}>
            <TextLayoutPresets value={state.textLayoutId} onChange={(textLayoutId) => onChange(createTextLayoutPatch(textLayoutId, state))} />
          </TextAccordion>
        </div>
        <section className="settings-section background-section" aria-label="画布背景">
          <TextAccordion label="背景" preview={backgroundImage?.name ?? `纯色 · ${state.backgroundColor}`} open={canvasSection === 'background'} onOpen={() => openCanvasSection('background')}>
          <BackgroundImageField
            value={backgroundImage}
            onChange={onBackgroundImageChange}
          />
          {backgroundImage ? (
            <>
              <BackgroundPositionControls
                positionX={backgroundImage.positionX}
                positionY={backgroundImage.positionY}
                zoom={backgroundImage.zoom}
                onZoomChange={(zoom) => onBackgroundImageChange({ ...backgroundImage, zoom })}
                onChange={(positionX, positionY) =>
                  onBackgroundImageChange({
                    ...backgroundImage,
                    positionX,
                    positionY,
                  })
                }
              />
              <BackgroundAppearanceControls
                opacity={backgroundImage.opacity}
                blur={backgroundImage.blur}
                onOpacityChange={(opacity) =>
                  onBackgroundImageChange({ ...backgroundImage, opacity })
                }
                onBlurChange={(blur) =>
                  onBackgroundImageChange({ ...backgroundImage, blur })
                }
              />
            </>
          ) : null}
          <ColorField
            label="背景颜色"
            value={state.backgroundColor}
            onChange={(backgroundColor) => onChange({ backgroundColor })}
          />
          </TextAccordion>
        </section>
        <SavedLayoutRecords
          records={savedRecords}
          recordName={recordName}
          justSaved={justSaved}
          canSavePhoto={Boolean(backgroundImage)}
          onRecordNameChange={onRecordNameChange}
          onSave={onSaveRecord}
          onExport={onExportRecords}
          onImport={onImportRecords}
          onRename={onRenameRecord}
          onToggleFavorite={onToggleFavoriteRecord}
          onApply={onApplyRecord}
          onRemove={onRemoveRecord}
        />
      </aside>
    </>
  )
}
