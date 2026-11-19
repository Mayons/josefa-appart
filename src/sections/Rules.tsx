import { Ban, CalendarX, Car, Clock3, DoorOpen, type LucideIcon, Moon, PawPrint, ScrollText, Users } from 'lucide-react';
import { PlaceholderTag } from '../components/PlaceholderTag';
import { SectionHead } from '../components/SectionHead';
import type { PropertyRule, RuleKind } from '../domain/types';
import './rules.css';

const RULE_ICON: Record<RuleKind, LucideIcon> = {
  check_in: DoorOpen,
  check_out: Clock3,
  smoking: Ban,
  pets: PawPrint,
  visitors: Users,
  noise: Moon,
  parking: Car,
  general: ScrollText,
  cancellation: CalendarX,
};

export function Rules({ rules }: { rules: PropertyRule[] }) {
  if (rules.length === 0) return null;
  return (
    <section className="section rules" aria-labelledby="rules-title">
      <div className="container">
        <SectionHead id="rules-title" eyebrow="Información útil" title="Bueno saber antes de llegar">
          Normas simples para que todos disfrutemos la estadía.
        </SectionHead>
        <dl className="rules__list">
          {rules.map((r) => {
            const Icon = RULE_ICON[r.kind];
            return (
              <div key={r.id} className="rule">
                <dt>
                  <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                  {r.title}
                  <PlaceholderTag status={r.status} />
                </dt>
                <dd>{r.body}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
