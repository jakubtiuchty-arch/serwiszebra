'use client'

import '@fontsource/roboto-condensed/700.css'
import './podglad-zpl.css'
import { useEffect, useRef } from 'react'
import { mountPodglad } from './podglad'

/** Edytor kodu ZPL i podgląd etykiety. Całość działa w przeglądarce. */
export default function PodgladZpl() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    return mountPodglad(ref.current)
  }, [])

  return (
    <div ref={ref} className="zpl-tool">
      <div className="zpl-cols">
        <section className="zpl-col" aria-labelledby="zpl-h-kod">
          <div className="zpl-bar">
            <h2 id="zpl-h-kod">Kod ZPL</h2>
            <div className="zpl-tools">
              <select data-el="example" aria-label="Wstaw przykład" defaultValue="" />
              <button data-el="open" className="zpl-btn" type="button">
                Otwórz plik
              </button>
              <input data-el="file" type="file" accept=".zpl,.prn,.txt,text/plain" hidden />
              <button data-el="clear" className="zpl-btn" type="button">
                Wyczyść
              </button>
            </div>
          </div>
          <div data-el="editor" className="zpl-editor" />
          <div className="zpl-notes">
            <h3>
              Uwagi <span data-el="lint-summary" className="zpl-count" />
            </h3>
            <ul data-el="lint-list" aria-live="polite" />
          </div>
        </section>

        <section className="zpl-col" aria-labelledby="zpl-h-etykieta">
          <div className="zpl-bar">
            <h2 id="zpl-h-etykieta">Etykieta</h2>
            <div className="zpl-tools zpl-settings">
              <label>
                Gęstość
                <select data-el="dpmm" defaultValue="8">
                  <option value="6">6 dpmm (152 dpi)</option>
                  <option value="8">8 dpmm (203 dpi)</option>
                  <option value="12">12 dpmm (300 dpi)</option>
                  <option value="24">24 dpmm (600 dpi)</option>
                </select>
              </label>
              <label>
                Rozmiar
                <select data-el="preset" />
              </label>
              <span data-el="custom-size" className="zpl-size" hidden>
                <input data-el="width" type="number" min="0.1" step="0.01" inputMode="decimal" aria-label="Szerokość" />
                <span aria-hidden="true">×</span>
                <input data-el="height" type="number" min="0.1" step="0.01" inputMode="decimal" aria-label="Wysokość" />
                <select data-el="unit" aria-label="Jednostka" defaultValue="in">
                  <option value="in">cale</option>
                  <option value="mm">mm</option>
                </select>
              </span>
            </div>
          </div>

          <div data-el="stage" className="zpl-stage">
            <canvas data-el="label" aria-label="Podgląd etykiety" />
          </div>

          <div className="zpl-under">
            <span data-el="pager" className="zpl-group" hidden>
              <button data-el="prev" className="zpl-btn zpl-small" type="button" aria-label="Poprzednia etykieta">
                ‹
              </button>
              <span data-el="page-info" className="zpl-page" />
              <button data-el="next" className="zpl-btn zpl-small" type="button" aria-label="Następna etykieta">
                ›
              </button>
            </span>
            <span className="zpl-group">
              <button data-el="rotate" className="zpl-btn zpl-small" type="button" title="Obraca tylko podgląd, kod zostaje bez zmian">
                Obróć <span data-el="rotation-label" />
              </button>
              <button className="zpl-btn zpl-small" data-zoom="fit" type="button">
                Dopasuj
              </button>
              <button className="zpl-btn zpl-small" data-zoom="1" type="button">
                1:1
              </button>
              <button className="zpl-btn zpl-small" data-zoom="2" type="button">
                2:1
              </button>
            </span>
            <span className="zpl-group">
              <button data-el="png" className="zpl-btn zpl-primary" type="button">
                Pobierz PNG
              </button>
              <button data-el="pdf" className="zpl-btn" type="button">
                Pobierz PDF
              </button>
            </span>
          </div>
          <p data-el="status" className="zpl-status" />
        </section>
      </div>
    </div>
  )
}
