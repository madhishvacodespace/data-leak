import { useState } from 'react';
import { ShieldPlus } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useVault } from '../context/VaultContext';
import {
  generateRsaKeyPairPem,
  shortenPemPreview,
  triggerTextDownload,
} from '../lib/crypto';
import { getKeyMaterial, saveKeyMaterial } from '../lib/indexedDb';
import type { RsaKeyPairRecord } from '../types/vault';

export function KeysPage() {
  const { keys, settings, addKeyPair, toggleKeyReveal, revokeKeyPair, openModal, showToast } =
    useVault();
  const [generating, setGenerating] = useState(false);
  const [revealedPreviews, setRevealedPreviews] = useState<Record<string, string>>({});

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const pair = await generateRsaKeyPairPem(settings.defaultKeyLength);
      const id = `KEY-${Math.floor(8850 + Math.random() * 140)}`;
      await saveKeyMaterial({
        keyId: id,
        publicKeyPem: pair.publicKeyPem,
        privateKeyPem: pair.privateKeyPem,
      });
      addKeyPair({
        id,
        owner: 'Dr. Elena Vance',
        created: '29 Dec 2026',
        bits: pair.bits,
        status: 'Active',
        publicKeyPem: pair.publicKeyPem,
        privateKeyMasked: 'Protected in IndexedDB (demonstration area only)',
        fingerprint: pair.fingerprint,
        revealed: false,
        isRealWebCrypto: true,
      });
      showToast(`Generated RSA-${pair.bits} key pair ${id}`, 'success');
    } catch {
      showToast('Failed to generate RSA key pair.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleReveal = async (key: RsaKeyPairRecord) => {
    if (!key.revealed && key.isRealWebCrypto && !revealedPreviews[key.id]) {
      const mat = await getKeyMaterial(key.id);
      if (mat) {
        setRevealedPreviews((prev) => ({
          ...prev,
          [key.id]: shortenPemPreview(mat.privateKeyPem),
        }));
      }
    }
    toggleKeyReveal(key.id);
  };

  const handleCopyPublic = async (key: RsaKeyPairRecord) => {
    try {
      await navigator.clipboard.writeText(key.publicKeyPem);
      showToast(`Copied public key ${key.id}`, 'success');
    } catch {
      showToast(`Public key ${key.id} selected for copy`);
    }
  };

  const handleDownloadPublic = (key: RsaKeyPairRecord) => {
    triggerTextDownload(`${key.id}-public.pem`, key.publicKeyPem, 'application/x-pem-file');
    showToast(`Downloaded ${key.id}-public.pem`, 'success');
  };

  const handleRevoke = (key: RsaKeyPairRecord) => {
    openModal({
      title: `Revoke ${key.id}?`,
      confirmLabel: 'Revoke Key',
      isDestructive: true,
      content: (
        <p>
          Revoking <strong className="text-on-surface">{key.id}</strong> prevents new encryptions and
          flags future decryption attempts for review.
        </p>
      ),
      onConfirm: () => {
        revokeKeyPair(key.id);
        showToast(`Revoked ${key.id}`);
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="font-body text-body-md text-on-surface-variant">
          Public key metadata is stored in LocalStorage. Generated private keys are kept out of
          LocalStorage and masked by default for this college demonstration.
        </p>
        <button
          type="button"
          disabled={generating}
          onClick={() => void handleGenerate()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg font-medium transition-colors disabled:opacity-60"
        >
          <ShieldPlus className="w-4 h-4" aria-hidden="true" />
          <span>
            {generating ? 'Generating...' : `Generate RSA Key Pair (${settings.defaultKeyLength}-bit)`}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {keys.map((k) => (
          <article
            key={k.id}
            className="bg-surface-container-lowest border border-outline-variant/60 rounded-md p-6 shadow-sm flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-mono-sm text-secondary">{k.id}</span>
                <h3 className="font-title text-title-md font-semibold text-on-surface">
                  {k.owner}
                </h3>
              </div>
              <StatusTag
                label={k.status}
                tone={k.status === 'Active' ? 'success' : 'error'}
              />
            </div>

            <div className="text-body-md text-on-surface-variant flex flex-wrap gap-x-4 gap-y-1">
              <span>
                Created: <span className="font-mono text-mono-sm tabular-nums">{k.created}</span>
              </span>
              <span className="font-mono text-mono-sm">RSA-{k.bits}</span>
              <span className="font-mono text-[11px] truncate">{k.fingerprint}</span>
            </div>

            <div>
              <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                Public Key
              </span>
              <p className="mt-1 p-2.5 rounded-md bg-surface font-mono text-mono-sm truncate text-on-surface">
                {shortenPemPreview(k.publicKeyPem)}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                  Protected Private Key Area
                </span>
                <button
                  type="button"
                  onClick={() => void handleToggleReveal(k)}
                  className="font-label text-[11px] font-semibold text-secondary hover:underline"
                >
                  {k.revealed ? 'Mask' : 'Reveal'}
                </button>
              </div>
              <p className="mt-1 p-2.5 rounded-md bg-surface font-mono text-mono-sm truncate text-on-surface">
                {k.revealed
                  ? revealedPreviews[k.id] ?? k.privateKeyMasked
                  : '••••••••••••••••••••••••••••••••••••'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-outline-variant/40">
              {k.status === 'Active' && (
                <button
                  type="button"
                  onClick={() => handleRevoke(k)}
                  className="px-3 py-1.5 rounded-md border border-error/40 text-error font-label text-label-md font-medium hover:bg-error-container/30 mr-auto"
                >
                  Revoke
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleCopyPublic(k)}
                className="px-3 py-1.5 rounded-md border border-outline-variant font-label text-label-md font-medium text-on-surface hover:bg-surface-container-low"
              >
                Copy Public Key
              </button>
              <button
                type="button"
                onClick={() => handleDownloadPublic(k)}
                className="px-3 py-1.5 rounded-md bg-secondary text-on-secondary font-label text-label-md font-medium hover:bg-primary"
              >
                Download Public Key
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
