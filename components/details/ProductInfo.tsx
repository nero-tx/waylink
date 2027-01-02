"use client";

import {
  AlertTriangle,
  BedDouble,
  Check,
  Info,
  LucideIcon,
  Utensils,
} from "lucide-react";
import { ReactNode, useState } from "react";
import { cn } from "@/lib/utils";
import {
  ExperienceDetails,
  Itinerary,
  TransportDetails,
} from "@/lib/all-types";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t pt-6">
      <h2 className="mb-4 text-xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

const label = (value: string) => value.replace(/[_-]/g, " ").toLowerCase();

function PointList({
  items,
  icon: Icon,
  iconClass,
}: {
  items: string[];
  icon: LucideIcon;
  iconClass: string;
}) {
  return (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-sm leading-6">
          <Icon className={cn("mt-1 size-4 shrink-0", iconClass)} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function ExperienceSections({ exp }: { exp: ExperienceDetails }) {
  const included = exp.included ?? [];
  const notIncluded = exp.notIncluded ?? [];
  const requirements = exp.requirements ?? [];

  return (
    <div className="space-y-8">
      {(included.length > 0 || notIncluded.length > 0) && (
        <Block title="What’s included">
          <div className="grid gap-6 sm:grid-cols-2">
            {included.length > 0 && (
              <div className="text-emerald-600 dark:text-emerald-400">
                <PointList
                  items={included}
                  icon={Check}
                  iconClass="text-emerald-500"
                />
              </div>
            )}
            {notIncluded.length > 0 && (
              <div className="text-destructive">
                <PointList
                  items={notIncluded}
                  icon={Info}
                  iconClass="text-red-500"
                />
              </div>
            )}
          </div>
        </Block>
      )}

      {(requirements.length > 0 || exp.ageRestriction) && (
        <Block title="Before you go">
          <div className="space-y-4 rounded-md bg-orange-100 p-4 dark:bg-orange-500/15">
            <PointList
              items={requirements}
              icon={Info}
              iconClass="text-orange-600 dark:text-orange-400"
            />
            {exp.ageRestriction && (
              <p className="text-sm">
                Age restriction:{" "}
                <span className="font-semibold">{exp.ageRestriction}</span>
              </p>
            )}
          </div>
        </Block>
      )}
    </div>
  );
}

export default function ItinerarySection({
  itineraries,
}: {
  itineraries: Itinerary[];
}) {
  const [expanded, setExpanded] = useState(false);
  const days = [...itineraries].sort((a, b) => a.dayNumber - b.dayNumber);
  const visible = expanded ? days : days.slice(0, 5);

  return (
    <Block title="Itinerary">
      {days.length === 0 && (
        <p className="text-sm text-muted-foreground">
          The day-by-day plan hasn’t been added yet.
        </p>
      )}

      <ol>
        {visible.map((day) => (
          <li key={day.id} className="relative flex gap-4 pb-8 last:pb-0">
            <div className="flex w-9 shrink-0 justify-center">
              <span className="z-10 flex size-9 items-center justify-center rounded-full bg-orange-500 text-sm font-bold">
                {day.dayNumber}
              </span>
            </div>
            <span className="absolute top-9 bottom-0 left-4.25 w-0.5 bg-orange-500/30 [li:last-child>&]:hidden" />

            <div className="min-w-0 flex-1 pt-1.5">
              <h3 className="font-bold leading-snug">{day.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {day.description}
              </p>

              {!!day.activities?.length && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {day.activities.map((activity, i) => (
                    <li
                      key={i}
                      className="rounded-full bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700 dark:bg-orange-500/15 dark:text-orange-400"
                    >
                      {activity}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-3 flex flex-wrap gap-4 text-xs">
                {!!day.mealsIncluded?.length && (
                  <span className="flex items-center gap-1.5">
                    <Utensils className="size-3.5" />
                    {day.mealsIncluded.join(", ")}
                  </span>
                )}
                {day.accommodationInfo && (
                  <span className="flex items-center gap-1.5">
                    <BedDouble className="size-3.5" />
                    {day.accommodationInfo}
                  </span>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>

      {days.length > 5 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="mt-6 w-full rounded-full border py-2.5 text-sm font-semibold"
        >
          {expanded ? "Show fewer days" : `Show all ${days.length} days`}
        </button>
      )}
    </Block>
  );
}

export function TransportSections({ tr }: { tr: TransportDetails }) {
  const stops = [
    { name: "Departure", address: tr.departureAddress },
    { name: "Arrival", address: tr.arrivalAddress },
  ].filter((stop) => stop.address);

  const facts = [
    { name: "Vehicle", value: label(tr.transportType) },
    { name: "Class", value: tr.transportClass && label(tr.transportClass) },
    { name: "Seat", value: tr.seatType && label(tr.seatType) },
    { name: "Luggage", value: tr.luggageAllowance },
    {
      name: "Extra luggage",
      value: Number(tr.extraLuggageFee) > 0 ? `$${tr.extraLuggageFee}` : null,
    },
  ].filter((fact) => fact.value);

  return (
    <div className="space-y-8">
      <Block title="Your journey">
        {stops.length > 0 && (
          <ol>
            {stops.map((stop, i) => (
              <li
                key={stop.name}
                className="relative flex gap-4 pb-6 last:pb-0"
              >
                {i < stops.length - 1 && (
                  <span className="absolute top-5 bottom-0 left-1.75 w-0.5 bg-blue-600/30" />
                )}
                <span
                  className={cn(
                    "mt-1 size-4 shrink-0 rounded-full border-4 border-blue-600",
                    stop.name === "Arrival" && "bg-blue-600",
                  )}
                />
                <div className="min-w-0">
                  <p className="font-semibold wrap-break-word">
                    {stop.address}
                  </p>
                  <p className="text-sm text-muted-foreground">{stop.name}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 inline-block rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
          {tr.hasDirectRoute ? "Direct route" : "With stops"}
          {tr.distance != null && `, ${tr.distance} km`}
        </p>
      </Block>

      <Block title="On board">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.name}>
              <dt className="text-sm text-muted-foreground">{fact.name}</dt>
              <dd className="font-semibold first-letter:uppercase">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>

        {!!tr.amenities?.length && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {tr.amenities.map((amenity) => (
              <li
                key={amenity}
                className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm"
              >
                <Check className="size-4 text-blue-600 dark:text-blue-400" />
                {amenity}
              </li>
            ))}
          </ul>
        )}
      </Block>

      {!!tr.importantNotes?.length && (
        <Block title="Before you travel">
          <ul className="space-y-2 rounded-lg bg-amber-50 p-4 dark:bg-amber-500/10">
            {tr.importantNotes.map((note) => (
              <li key={note} className="flex gap-3 text-sm leading-6">
                <AlertTriangle className="mt-1 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                {note}
              </li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  );
}
