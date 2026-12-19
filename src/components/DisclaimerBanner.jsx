import { Info } from 'lucide-react';
import { DISCLAIMER_TEXT } from '../utils/safety';

export default function DisclaimerBanner({ compact = false }) {
  return (
    <div className={`disclaimer-banner ${compact ? 'compact' : ''}`} role="note">
      <Info size={16} className="disclaimer-icon" />
      <span>{DISCLAIMER_TEXT}</span>
    </div>
  );
}
