import { clothImage } from '../cloth/plaid';
import { scenes } from '../cloth/scenes';
import { profile } from '../content/profile';
import Cloth from '../site/Cloth';

const home = scenes.find((s) => s.id === 'home')!.cloth;

/** The maker's label, sewn onto the same Madras check the story ends on. */
export default function About() {
  return (
    <Cloth id="about" title="About me" className="about" style={{ backgroundImage: clothImage(home, 4) }}>
      <div className="maker">
        <p className="maker-name">{profile.name}</p>
        <p className="text-balance font-bold">{profile.tagline}</p>
        <p>{profile.role}</p>
        <p className="lead mt-6">{profile.intro}</p>
        {profile.bio.map((b) => (
          <p key={b} className="lead">
            {b}
          </p>
        ))}
        <p className="mt-6 font-bold">{profile.availability}</p>
        <dl>
          <div>
            <dt>Languages</dt>
            {profile.languages.map((l) => (
              <dd key={l}>{l}</dd>
            ))}
          </div>
          <div>
            <dt>Interests</dt>
            {profile.interests.map((l) => (
              <dd key={l}>{l}</dd>
            ))}
          </div>
        </dl>
        <p className="maker-origin">{profile.location}</p>
      </div>
    </Cloth>
  );
}
