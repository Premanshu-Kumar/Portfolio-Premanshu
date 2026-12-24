import type { Project } from "@/lib/data";

/** Credits everyone on work done with others. */
export default function Team({ team }: { team: Project["team"] }) {
  if (!team) return null;
  return (
    <p className="team">
      <strong>Team project.</strong> {team.part} Built with{" "}
      {team.people.map(({ name, href }, i) => (
        <span key={name}>
          {i > 0 && (i === team.people.length - 1 ? " and " : ", ")}
          {href ? <a href={href} target="_blank" rel="noreferrer">{name}</a> : name}
        </span>
      ))}.
    </p>
  );
}
