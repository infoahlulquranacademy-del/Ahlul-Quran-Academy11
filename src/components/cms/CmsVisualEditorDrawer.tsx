import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Link2, Palette, RotateCcw, Save, Sparkles, Trash2, X } from 'lucide-react';
import { isValidHexColor, sanitizeCmsHref, useCms, type CmsCourseItem } from '../../lib/cms.tsx';

export const CmsVisualEditorDrawer: React.FC = () => {
  const {
    isAdmin,
    activeTarget,
    blocks,
    courses,
    closeEditor,
    saveBlock,
    resetBlock,
    saveCourse,
    resetCourse,
    uploadImageAsset,
  } = useCms();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  // Block fields
  const [value, setValue] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [color, setColor] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  // Course fields
  const [courseDraft, setCourseDraft] = useState<CmsCourseItem | null>(null);
  const [featuresText, setFeaturesText] = useState('');

  useEffect(() => {
    setError('');
    if (!activeTarget) return;

    if (activeTarget.targetType === 'course' && activeTarget.defaultCourse) {
      const existing = courses[activeTarget.blockId] || activeTarget.defaultCourse;
      setCourseDraft({ ...existing });
      setFeaturesText((existing.features || []).join('\n'));
      return;
    }

    const existingBlock = blocks[activeTarget.blockId];
    setValue(existingBlock?.value ?? activeTarget.defaultValue);
    setLinkUrl(existingBlock?.linkUrl ?? activeTarget.defaultLinkUrl ?? '');
    setColor(existingBlock?.color ?? activeTarget.defaultColor ?? '');
    setImageUrl(existingBlock?.imageUrl ?? activeTarget.defaultImageUrl ?? '');
  }, [activeTarget, blocks, courses]);

  if (!isAdmin || !activeTarget) return null;

  const isCourse = activeTarget.targetType === 'course' && courseDraft;
  const hasOverride = isCourse
    ? Boolean(courses[activeTarget.blockId])
    : Boolean(blocks[activeTarget.blockId]);

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const uploadedUrl = await uploadImageAsset(file);
      if (isCourse) {
        setCourseDraft((prev) => (prev ? { ...prev, imageUrl: uploadedUrl } : prev));
      } else {
        setImageUrl(uploadedUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isCourse && courseDraft) {
      if (courseDraft.title.trim().length < 2 || courseDraft.description.trim().length < 4) {
        setError('Please enter a valid course title and description.');
        return;
      }
      const cleanCta = sanitizeCmsHref(courseDraft.ctaUrl) || '#registration';
      if (!isValidHexColor(courseDraft.accentColor)) {
        setError('Please pick a valid 6-digit hex color.');
        return;
      }
      setSaving(true);
      try {
        await saveCourse({
          ...courseDraft,
          title: courseDraft.title.trim(),
          badge: courseDraft.badge.trim(),
          duration: courseDraft.duration.trim(),
          description: courseDraft.description.trim(),
          features: featuresText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, 8),
          ctaLabel: courseDraft.ctaLabel.trim() || 'Enroll Now',
          ctaUrl: cleanCta,
        });
        closeEditor();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save course.');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (linkUrl.trim() && !sanitizeCmsHref(linkUrl)) {
      setError('Link URL must start with https://, http://, /, #, mailto:, or tel:.');
      return;
    }
    if (color.trim() && !isValidHexColor(color)) {
      setError('Color must be a 6-digit hex code like #0b1b3d.');
      return;
    }

    setSaving(true);
    try {
      await saveBlock({
        blockId: activeTarget.blockId,
        kind: activeTarget.kind,
        value,
        linkUrl: linkUrl.trim(),
        color: color.trim(),
        imageUrl: imageUrl.trim(),
      });
      closeEditor();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setError('');
    setSaving(true);
    try {
      if (isCourse) {
        await resetCourse(activeTarget.blockId);
      } else {
        await resetBlock(activeTarget.blockId);
      }
      closeEditor();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore default.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex justify-end bg-[#07132e]/45 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-l border-[#d6e0f0]">
        <div className="flex items-center justify-between border-b border-[#e4e8f0] bg-[#0b1b3d] px-5 py-4 text-white">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#f3d279] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Visual CMS Editor
            </div>
            <h3 className="truncate text-base font-bold text-white">{activeTarget.label}</h3>
          </div>
          <button
            type="button"
            onClick={closeEditor}
            aria-label="Close editor"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-5 text-sm text-[#0b1b3d]">
          {error && (
            <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs font-semibold text-[#b91c1c]">
              {error}
            </div>
          )}

          {isCourse && courseDraft ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">Course Title</label>
                <input
                  type="text"
                  maxLength={120}
                  value={courseDraft.title}
                  onChange={(e) => setCourseDraft({ ...courseDraft, title: e.target.value })}
                  className="w-full rounded-xl border border-[#d6e0f0] px-3.5 py-2.5 text-sm font-semibold focus:border-[#d4a437] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">Badge Label</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={courseDraft.badge}
                    onChange={(e) => setCourseDraft({ ...courseDraft, badge: e.target.value })}
                    className="w-full rounded-xl border border-[#d6e0f0] px-3 py-2 text-sm focus:border-[#d4a437] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">Duration</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={courseDraft.duration}
                    onChange={(e) => setCourseDraft({ ...courseDraft, duration: e.target.value })}
                    className="w-full rounded-xl border border-[#d6e0f0] px-3 py-2 text-sm focus:border-[#d4a437] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">Description</label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={courseDraft.description}
                  onChange={(e) => setCourseDraft({ ...courseDraft, description: e.target.value })}
                  className="w-full rounded-xl border border-[#d6e0f0] px-3.5 py-2.5 text-sm focus:border-[#d4a437] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">
                  Key Highlights (1 per line, max 8)
                </label>
                <textarea
                  rows={4}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  className="w-full rounded-xl border border-[#d6e0f0] px-3.5 py-2 text-xs font-medium focus:border-[#d4a437] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">Button Text</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={courseDraft.ctaLabel}
                    onChange={(e) => setCourseDraft({ ...courseDraft, ctaLabel: e.target.value })}
                    className="w-full rounded-xl border border-[#d6e0f0] px-3 py-2 text-sm focus:border-[#d4a437] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">Button URL</label>
                  <input
                    type="text"
                    maxLength={500}
                    value={courseDraft.ctaUrl}
                    onChange={(e) => setCourseDraft({ ...courseDraft, ctaUrl: e.target.value })}
                    className="w-full rounded-xl border border-[#d6e0f0] px-3 py-2 text-sm focus:border-[#d4a437] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#4a6484] uppercase">
                  <ImagePlus className="h-3.5 w-3.5" />
                  Course Banner Image
                </label>
                {courseDraft.imageUrl && (
                  <div className="relative mb-2 overflow-hidden rounded-xl border border-[#d6e0f0]">
                    <img
                      src={courseDraft.imageUrl}
                      alt={courseDraft.title}
                      className="h-32 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCourseDraft({ ...courseDraft, imageUrl: '' })}
                      className="absolute top-2 right-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0b1b3d]/85 px-2 py-1 text-[11px] font-bold text-white"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Image URL or upload…"
                    value={courseDraft.imageUrl}
                    onChange={(e) => setCourseDraft({ ...courseDraft, imageUrl: e.target.value })}
                    className="flex-1 rounded-xl border border-[#d6e0f0] px-3 py-2 text-xs focus:border-[#d4a437] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer rounded-xl bg-[#eff6ff] px-3 py-2 text-xs font-bold text-[#0b1b3d] border border-[#bfdbfe] hover:bg-[#dbeafe]"
                  >
                    {uploading ? 'Uploading…' : 'Upload'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {(activeTarget.kind === 'text' ||
                activeTarget.kind === 'button' ||
                activeTarget.kind === 'section') && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#4a6484] uppercase">
                    {activeTarget.kind === 'button' ? 'Button Label' : 'Content Text'}
                  </label>
                  {activeTarget.kind === 'button' || (activeTarget.defaultValue?.length || 0) < 70 ? (
                    <input
                      type="text"
                      maxLength={2500}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      className="w-full rounded-xl border border-[#d6e0f0] px-3.5 py-2.5 text-sm font-medium focus:border-[#d4a437] focus:outline-none"
                    />
                  ) : (
                    <textarea
                      rows={5}
                      maxLength={2500}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      className="w-full rounded-xl border border-[#d6e0f0] px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#d4a437] focus:outline-none"
                    />
                  )}
                </div>
              )}

              {activeTarget.kind === 'button' && (
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#4a6484] uppercase">
                    <Link2 className="h-3.5 w-3.5" />
                    Destination Link / URL
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    placeholder="#registration or /games or https://…"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    className="w-full rounded-xl border border-[#d6e0f0] px-3.5 py-2.5 text-sm focus:border-[#d4a437] focus:outline-none"
                  />
                </div>
              )}

              {(activeTarget.kind === 'image' || activeTarget.defaultImageUrl !== undefined) && (
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#4a6484] uppercase">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Section Image
                  </label>
                  {imageUrl && (
                    <div className="relative mb-2 overflow-hidden rounded-xl border border-[#d6e0f0] bg-[#f8fafd]">
                      <img src={imageUrl} alt={activeTarget.label} className="h-40 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="absolute top-2 right-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0b1b3d]/85 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        <Trash2 className="h-3 w-3" /> Clear
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={600}
                      placeholder="Image URL or upload file…"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      className="flex-1 rounded-xl border border-[#d6e0f0] px-3 py-2 text-xs focus:border-[#d4a437] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="cursor-pointer rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-3.5 py-2 text-xs font-bold text-[#0b1b3d] transition hover:bg-[#dbeafe]"
                    >
                      {uploading ? 'Uploading…' : 'Upload File'}
                    </button>
                  </div>
                </div>
              )}

              {(activeTarget.kind === 'color' ||
                activeTarget.kind === 'button' ||
                activeTarget.kind === 'section' ||
                activeTarget.defaultColor !== undefined) && (
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#4a6484] uppercase">
                    <Palette className="h-3.5 w-3.5" />
                    Accent / Background Color (Optional)
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="color"
                      value={isValidHexColor(color) && color ? color : '#0b1b3d'}
                      onChange={(e) => setColor(e.target.value)}
                      className="h-10 w-12 cursor-pointer rounded-lg border border-[#d6e0f0] bg-white p-0.5"
                    />
                    <input
                      type="text"
                      maxLength={16}
                      placeholder="Default theme color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="flex-1 rounded-xl border border-[#d6e0f0] px-3 py-2 text-xs font-mono focus:border-[#d4a437] focus:outline-none"
                    />
                    {color && (
                      <button
                        type="button"
                        onClick={() => setColor('')}
                        className="cursor-pointer rounded-lg border border-[#e4e8f0] px-2.5 py-2 text-xs font-semibold text-[#5b6b8f] hover:text-[#0b1b3d]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={handleImageFileChange}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e4e8f0] pt-4">
            {hasOverride ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs font-bold text-[#b91c1c] hover:bg-[#fee2e2]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Default
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeEditor}
                className="cursor-pointer rounded-xl border border-[#d6e0f0] px-4 py-2.5 text-xs font-bold text-[#4a6484] hover:bg-[#f8fafd]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0b1b3d] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#16306a] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5 text-[#d4a437]" />
                {saving ? 'Saving…' : 'Save Change'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
