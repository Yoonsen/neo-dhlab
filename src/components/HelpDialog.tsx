import React, { useEffect, useRef } from 'react';
import { UiStrings } from '../i18n';

interface HelpDialogProps {
  open: boolean;
  t: UiStrings;
  onClose: () => void;
  onTryQuery?: (q: string) => void;
}

export const HelpDialog: React.FC<HelpDialogProps> = ({
  open,
  t,
  onClose,
  onTryQuery,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const tryExample = (q: string) => {
    if (onTryQuery) {
      onTryQuery(q);
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="corpus-modal help-modal"
      aria-label={t.helpTitle}
      onClose={onClose}
    >
      <div className="modal-header">
        <h2>{t.helpTitle}</h2>
        <button
          type="button"
          className="btn-icon"
          aria-label={t.closeBtn}
          onClick={onClose}
        >
          ✕
        </button>
      </div>

      <div className="help-content">
        <p>{t.helpIntro}</p>

        <section className="help-section">
          <h3>{t.helpSec1Title}</h3>
          <p>{t.helpSec1Desc}</p>
        </section>

        <section className="help-section">
          <h3>{t.helpSec2Title}</h3>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th scope="col">{t.colCountMode}</th>
                  <th scope="col">{t.colExpression}</th>
                  <th scope="col">Payload / countMode</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Single (tf)</th>
                  <td>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => tryExample('demokrati')}
                    >
                      <code>demokrati</code>
                    </button>
                  </td>
                  <td>
                    <code>countMode: "tf"</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Pairs (W)</th>
                  <td>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => tryExample('demokrati diktatur')}
                    >
                      <code>demokrati diktatur</code>
                    </button>
                  </td>
                  <td>
                    <code>countMode: "pairs"</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Anchor (<code>^</code>)</th>
                  <td>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => tryExample('demokrati ^diktatur')}
                    >
                      <code>demokrati ^diktatur</code>
                    </button>
                  </td>
                  <td>
                    <code>countMode: "anchor"</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">3+ Spans</th>
                  <td>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => tryExample('krig fred Europa')}
                    >
                      <code>krig fred Europa</code>
                    </button>
                  </td>
                  <td>
                    <code>countMode: "spans"</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Phrase</th>
                  <td>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => tryExample('"i forhold til"')}
                    >
                      <code>"i forhold til"</code>
                    </button>
                  </td>
                  <td>
                    <code>countMode: "sequence"</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Multi (<code>,</code>)</th>
                  <td>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => tryExample('demokrati, diktatur')}
                    >
                      <code>demokrati, diktatur</code>
                    </button>
                  </td>
                  <td>Sequential multi-query</td>
                </tr>
                <tr>
                  <th scope="row">OR / Wildcard</th>
                  <td>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => tryExample('(skib OR skip) storm')}
                    >
                      <code>(skib OR skip) storm</code>
                    </button>
                  </td>
                  <td>
                    <code>termGroups</code> / <code>demokrati*</code> /{' '}
                    <code>"i forhold|forbindelse til"</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Tegn / Escape (<code>\</code>)</th>
                  <td>
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={() => tryExample('., \\,')}
                    >
                      <code>., \,</code>
                    </button>
                  </td>
                  <td>
                    <code>\,</code> (komma), <code>\(</code>, <code>\)</code>,{' '}
                    <code>\|</code>, <code>\^</code>, <code>\*</code>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="help-section">
          <h3>{t.helpSec3Title}</h3>
          <p>{t.helpSec3Desc}</p>
          <ul>
            <li>
              <strong>
                <code>WHERE</code> / <code>{'{ x | P(x) }'}</code>:
              </strong>{' '}
              <button
                type="button"
                className="btn-link-inline"
                onClick={() =>
                  tryExample('demokrati WHERE NEAR(demokrati diktatur, 10)')
                }
              >
                <code>demokrati WHERE NEAR(demokrati diktatur, 10)</code>
              </button>
              ,{' '}
              <button
                type="button"
                className="btn-link-inline"
                onClick={() =>
                  tryExample(
                    'demokrati WHERE NEAR(demokrati diktatur krig, 10)'
                  )
                }
              >
                <code>demokrati WHERE NEAR(demokrati diktatur krig, 10)</code>
              </button>
              ,{' '}
              <button
                type="button"
                className="btn-link-inline"
                onClick={() =>
                  tryExample('{demokrati | NEAR(demokrati diktatur, 10) AND krig}')
                }
              >
                <code>{'{demokrati | NEAR(demokrati diktatur, 10) AND krig}'}</code>
              </button>
            </li>
            <li>
              <strong>FTS5 <code>NEAR</code>:</strong>{' '}
              <button
                type="button"
                className="btn-link-inline"
                onClick={() => tryExample('NEAR(skib storm, 10)')}
              >
                <code>NEAR(skib storm, 10)</code>
              </button>
              ,{' '}
              <button
                type="button"
                className="btn-link-inline"
                onClick={() => tryExample('NEAR(skib storm, +10)')}
              >
                <code>NEAR(skib storm, +10)</code>
              </button>{' '}
              (<em>A → B</em>),{' '}
              <button
                type="button"
                className="btn-link-inline"
                onClick={() => tryExample('NEAR(skib ^storm, 10)')}
              >
                <code>NEAR(skib ^storm, 10)</code>
              </button>
            </li>
            <li>
              <strong>
                <code>AND</code>:
              </strong>{' '}
              <button
                type="button"
                className="btn-link-inline"
                onClick={() =>
                  tryExample('NEAR(skib storm, 5) AND NEAR(hav vind, 10)')
                }
              >
                <code>NEAR(skib storm, 5) AND NEAR(hav vind, 10)</code>
              </button>
            </li>
            <li>
              <strong>Elastic:</strong>{' '}
              <button
                type="button"
                className="btn-link-inline"
                onClick={() => tryExample('"demokrati diktatur"~10')}
              >
                <code>"demokrati diktatur"~10</code>
              </button>{' '}
              / <code>demokrati NEAR/10 diktatur</code>
            </li>
          </ul>
        </section>

        <section className="help-section">
          <h3>{t.helpSec4Title}</h3>
          <ul>
            <li>
              <strong>{t.metricPpm}:</strong>{' '}
              <code>(total / tokens) × 1,000,000</code>
            </li>
            <li>
              <strong>{t.metricCohort}:</strong>{' '}
              <code>f_i(y) / Σ f_j(y) × 100%</code>
            </li>
            <li>
              <strong>{t.metricCoverage}:</strong>{' '}
              <code>docs / books × 100%</code>
            </li>
            <li>
              <strong>{t.metricIntensity}:</strong> <code>total / docs</code>
            </li>
            <li>
              <strong>{t.metricClumping}:</strong>{' '}
              <code>books · (1 − e^(−total / books)) / docs</code>
            </li>
          </ul>
        </section>

        <section className="help-section">
          <h3>5. Konkordans, Kollokasjoner og Narrative buer</h3>
          <ul>
            <li>
              <strong>Fargemerket Konkordans & Nettbiblioteket:</strong> Støtter
              1–5 ord, OR-grupper (<code>skib|skip</code>), wildcards (
              <code>demokrati*</code>) og OR i fraser (
              <code>"i forhold|forbindelse til"</code>). Ankerordet (
              <code>^</code>) og hvert partnerledd får egen farge i linja. Klikk
              på boktittelen for å åpne boka direkte i Nettbiblioteket med
              søkeordene markert.
            </li>
            <li>
              <strong>Kollokasjoner med avstand (<code>/collocations_dist</code>):</strong>{' '}
              Viser ordene som opptrer i vinduet rundt målordet, frasen eller
              ankeret (f.eks. <code>krig ^fred</code>), med både frekvens (
              <code>counts</code>), rå snittavstand (<code>dist</code>) og
              bayesiansk avstand (<code>bdist</code> trukket mot nøytral avstand{' '}
              <code>μ₀</code>). Velg <strong>Foran | Etter (side om side)</strong>{' '}
              for å sammenligne venstre- og høyrekollokater direkte.
            </li>
            <li>
              <strong>Narrative buer (<code>/dispersion</code>):</strong> Klikk{' '}
              <strong>📈 Bue</strong> på en konkordansrad (eller åpne fanen{' '}
              <strong>Narrative buer</strong>) for å plotte hvordan søkeordene
              eller tegnene (f.eks. <code>., \,</code>) fordeler seg gjennom
              bokas tekstforløp (0–100 % eller faste ordvinduer). Velg opptil 10
              bøker for å sammenligne et forfatterskap etter hverandre, under
              hverandre eller summert oppå hverandre. Med et lite korpus viser
              fanen bare bøkene som har treff på søket. Buene er i slekt med
              Kurt Vonneguts «shapes of stories», og kalles derfor også
              Vonnegut-buer.
            </li>
            <li>
              <strong>Fano: bok:</strong> Viser om søkeordene kommer spredt
              eller i klumper gjennom boka, og hvor lange klumpene er, målt
              mot bokas egne ord (det grå båndet og «typisk ord»). Under
              figuren ligger <strong>Slik leser du Fano-figuren</strong>, som
              forklarer høyden, formen og når figuren ikke kan leses.
            </li>
            <li>
              <strong>Kurvestil & eksport:</strong> Både i{' '}
              <strong>Trender</strong> og <strong>Narrative buer</strong> kan du
              justere linjetykkelse, gjennomsiktighet (alpha) og fyll under
              kurve via <strong>Kurvestil ▾</strong>, og laste ned høyoppløselig{' '}
              <strong>PNG</strong> eller <strong>Excel (.xlsx)</strong>.
            </li>
          </ul>
          <p className="muted" style={{ fontSize: '0.82rem', marginBlockEnd: 0 }}>
            {t.helpCopyright}
          </p>
        </section>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn-primary" onClick={onClose}>
          {t.closeBtn}
        </button>
      </div>
    </dialog>
  );
};
