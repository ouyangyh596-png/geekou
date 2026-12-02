import React from 'react';
import { useLanguage } from '../language.js';
import images from './decorative-applications.json';
import './decorative-applications.css';

const mediaRoot = '/media/decorative-applications/';
const positions = ['50% 58%', '50% 50%', '50% 48%', '50% 50%', '50% 58%', '50% 55%', '50% 50%', '50% 55%', '50% 60%'];

export default function DecorativeApplications() {
  const { lang, content } = useLanguage();
  const copy = content.categories['decorative-film'];
  return <div className="decorative-applications">
    <section className="decorative-materials reveal" aria-labelledby="decorative-materials-title">
      <div className="decorative-applications-heading">
        <h2 id="decorative-materials-title" className="reveal headline-reveal">{copy.materialsTitle}</h2>
      </div>
      <div className="decorative-textures">
        {images.textures.map(item => <figure className="decorative-texture" key={item.file}>
          <img src={mediaRoot + item.file} alt={item[lang]} width={item.width} height={item.height} loading="lazy" decoding="async" />
          <figcaption>{item[lang]}</figcaption>
        </figure>)}
      </div>
    </section>
    <section className="decorative-specs reveal" aria-labelledby="decorative-specs-title">
      <div className="decorative-applications-heading">
        <h2 id="decorative-specs-title" className="reveal headline-reveal">{copy.specsTitle}</h2>
      </div>
      <table className="decorative-spec-table">
        <thead>
          <tr>{copy.specColumns.map(column => <th scope="col" key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {copy.specs.map(({ name, description }) => <tr key={name}>
            <th scope="row">{name}</th>
            <td>{description}</td>
          </tr>)}
        </tbody>
      </table>
    </section>
    <section className="decorative-application-gallery reveal" aria-labelledby="decorative-applications-title">
      <div className="decorative-applications-heading">
        <h2 id="decorative-applications-title" className="reveal headline-reveal">{copy.applicationsTitle}</h2>
      </div>
      <div className="decorative-applications-grid">
        {images.applications.map((item, index) => <figure className="decorative-application" key={item.file}>
          <img src={mediaRoot + item.file} alt={item[lang]} width={item.width} height={item.height} loading="lazy" decoding="async" style={{ objectPosition: positions[index] }} />
          <figcaption>{item[lang]}</figcaption>
        </figure>)}
      </div>
    </section>
  </div>;
}
