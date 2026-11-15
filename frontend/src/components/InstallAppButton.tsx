'use client';

import React, { useState } from 'react';
import { Download, Share, SquarePlus } from 'lucide-react';
import { Button, Modal } from './ui';
import { useInstallPrompt } from '../lib/pwa';
import { showToast } from '../lib/alerts';
import { APP_INFO } from '../constants';

const IOS_STEPS = [
  { icon: Share, text: <>Tap the <strong>Share</strong> button in the browser toolbar.</> },
  { icon: SquarePlus, text: <>Scroll down and choose <strong>Add to Home Screen</strong>.</> },
  { icon: null, text: <>Tap <strong>Add</strong>. {APP_INFO.name} opens from your home screen like any other app.</> },
];

/**
 * "Install app" button. Chrome, Edge and Android get the browser's own install dialog;
 * iPhone / iPad get the Add to Home Screen steps. Hidden once the app is installed.
 */
export const InstallAppButton: React.FC = () => {
  const { canInstall, needsIosSteps, promptInstall } = useInstallPrompt();
  const [showSteps, setShowSteps] = useState(false);

  if (!canInstall) return null;

  const handleClick = async () => {
    if (needsIosSteps) {
      setShowSteps(true);
      return;
    }
    if (await promptInstall()) showToast.success(`${APP_INFO.name} installed.`);
  };

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        className="header-install-btn"
        onClick={handleClick}
        title={`Install ${APP_INFO.name} on this device`}
        aria-label="Install app"
      >
        <Download size={14} aria-hidden />
        <span className="btn-label">Install app</span>
      </Button>

      <Modal
        isOpen={showSteps}
        onClose={() => setShowSteps(false)}
        title={`Install ${APP_INFO.name}`}
        maxWidth="420px"
        footer={
          <Button variant="primary" size="sm" onClick={() => setShowSteps(false)}>
            Got it
          </Button>
        }
      >
        <ol className="install-steps">
          {IOS_STEPS.map((step, i) => (
            <li key={i}>
              <span className="install-step-num">{i + 1}</span>
              <span className="install-step-text">
                {step.text}
                {step.icon && <step.icon size={15} aria-hidden className="install-step-icon" />}
              </span>
            </li>
          ))}
        </ol>
      </Modal>
    </>
  );
};
