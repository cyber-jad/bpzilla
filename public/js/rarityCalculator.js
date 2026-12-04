/**
 * BPZILLA - RARITY & "1 OF X" CALCULATION ENGINE (browser side)
 * The counting is done on the server, which holds the records; this file asks for the answer
 * and draws the Registry Certificate of Authenticity.
 */

const RARITY_CALCULATOR = {
  // Returns a promise: the matching cars are counted where the records are.
  calculateRarity: function(params) {
    return JDM_DATABASE.rpc('calculateRarity', [params]);
  },

  generateCertificateHTML: function(calcResult, chassisNumber = 'UNREGISTERED') {
    const certNumber = `BP-${Math.floor(100000 + Math.random() * 900000)}`;
    const issueDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    return `
      <div class="certificate-container" id="registry-certificate">
        <div class="certificate-border">
          <div class="certificate-inner">
            <div class="cert-watermark">JDM REGISTRY</div>
            
            <div class="cert-header">
              <div class="cert-logo-section">
                <span class="cert-japanese-seal">公認記録</span>
                <div class="cert-title-group">
                  <h2 class="cert-main-title">OFFICIAL REGISTRY CERTIFICATE</h2>
                  <p class="cert-subtitle">BPZILLA &mdash; NISSAN FACTORY RECORD ARCHIVE</p>
                </div>
              </div>
              <div class="cert-meta">
                <span class="cert-number">CERTIFICATE NO: <strong>${certNumber}</strong></span>
                <span class="cert-date">DATE OF ISSUE: <strong>${issueDate}</strong></span>
              </div>
            </div>

            <div class="cert-divider"></div>

            <div class="cert-body">
              <p class="cert-statement">
                This document certifies that the vehicle specification detailed below has been formally analyzed and indexed against the official Japanese factory production archives.
              </p>

              <div class="cert-grid">
                <div class="cert-field">
                  <label>VEHICLE MODEL</label>
                  <div class="cert-val highlight">${calcResult.modelName}</div>
                </div>
                <div class="cert-field">
                  <label>CHASSIS / VIN IDENTIFIER</label>
                  <div class="cert-val mono">${chassisNumber}</div>
                </div>
                <div class="cert-field">
                  <label>FACTORY TRIM / GRADE</label>
                  <div class="cert-val">${calcResult.trim}</div>
                </div>
                <div class="cert-field">
                  <label>FACTORY EXTERIOR PAINT</label>
                  <div class="cert-val">
                    <span class="cert-color-dot" style="background-color: ${calcResult.colorHex};"></span>
                    ${calcResult.colorCode} - ${calcResult.colorName}
                  </div>
                </div>
              </div>

              <div class="cert-rarity-box">
                <div class="rarity-stat-block">
                  <div class="rarity-label">PRODUCTION RARITY RANK</div>
                  <div class="rarity-big-number">${calcResult.oneOfXText}</div>
                  <div class="rarity-sub-badge ${calcResult.tierBadge}">${calcResult.tierName}</div>
                </div>
                <div class="rarity-details-list">
                  <div class="rarity-line"><span>Total FAST Records for Model:</span> <strong>${calcResult.totalModelProduction.toLocaleString()} Units</strong></div>
                  <div class="rarity-line"><span>Total in ${calcResult.colorCode} Paint:</span> <strong>${calcResult.totalInColor.toLocaleString()} Units (${calcResult.colorPercentage}%)</strong></div>
                  <div class="rarity-line"><span>Rarity Percentile:</span> <strong>Top ${(100 - calcResult.rarityPercentile).toFixed(2)}% Rarest Specification</strong></div>
                </div>
              </div>
            </div>

            <div class="cert-footer">
              <div class="cert-stamp">
                <div class="hanko-seal">
                  <span>登録</span>
                  <span>済証</span>
                </div>
                <div class="stamp-text">AUTHENTICATED BY THE BPZILLA ARCHIVE</div>
              </div>
              <div class="cert-signature-block">
                <div class="cert-sig-line"></div>
                <div class="cert-sig-title">Official Registry Archivist</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }
};

if (typeof window !== 'undefined') {
  window.RARITY_CALCULATOR = RARITY_CALCULATOR;
}
