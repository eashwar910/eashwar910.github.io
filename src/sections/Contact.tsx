import { profile } from '../content/profile';
import Cloth from '../site/Cloth';

/** A four-hole sewing button, sewn on with a cross of thread. */
const Button = ({ yarn, thread }: { yarn: string; thread: string }) => (
  <svg viewBox="-52 -52 104 104" aria-hidden="true">
    <circle r="48" fill={`rgb(var(--${yarn}))`} />
    <circle
      r="46"
      fill="none"
      stroke="rgb(255 255 255 / 0.3)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeDasharray="86 204"
      strokeDashoffset="-144"
    />
    <circle r="35" fill="rgb(0 0 0 / 0.13)" />
    <circle r="34" cy="1.6" fill={`rgb(var(--${yarn}))`} />
    {[-1, 1].map((x) =>
      [-1, 1].map((y) => (
        <circle key={`${x}${y}`} cx={x * 10} cy={y * 10} r="5.4" fill="rgb(0 0 0 / 0.55)" />
      )),
    )}
    <path
      d="M-10 -10 L10 10 M10 -10 L-10 10"
      stroke="rgb(0 0 0 / 0.35)"
      strokeWidth="7"
      strokeLinecap="round"
      transform="translate(1 2)"
    />
    <path
      d="M-10 -10 L10 10 M10 -10 L-10 10"
      stroke={`rgb(var(--${thread}))`}
      strokeWidth="6"
      strokeLinecap="round"
    />
  </svg>
);

// mailto only: a form needs a backend or a third-party service, and none was asked for.
export default function Contact() {
  const [user, host] = profile.email.split('@');
  const out = { target: '_blank', rel: 'noreferrer noopener' };
  return (
    <Cloth id="contact" title="Say hello" className="bg-madder text-rice">
      <p className="lead max-w-[34ch]">{profile.availability}</p>
      <ul className="buttons">
        <li>
          <a href={`mailto:${profile.email}`}>
            <Button yarn="turmeric" thread="madder" />
            <span>
              {user}
              <wbr />@{host}
            </span>
          </a>
        </li>
        <li>
          <a href={profile.github} {...out}>
            <Button yarn="rice" thread="ink" />
            <span>GitHub</span>
          </a>
        </li>
        <li>
          <a href={profile.linkedin} {...out}>
            <Button yarn="sky" thread="rice" />
            <span>LinkedIn</span>
          </a>
        </li>
        <li>
          {profile.resumeUrl ? (
            <a href={profile.resumeUrl} download>
              <Button yarn="paddy" thread="turmeric" />
              <span>Download resume (PDF)</span>
            </a>
          ) : (
            <span aria-disabled="true">
              <Button yarn="husk" thread="rice" />
              <span>Resume PDF coming soon</span>
            </span>
          )}
        </li>
      </ul>
    </Cloth>
  );
}
