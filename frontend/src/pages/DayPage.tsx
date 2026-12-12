import { Link, useParams } from 'react-router'
import { api } from '../api/client'
import AsyncView from '../components/AsyncView'
import SubEntryCard from '../components/SubEntryCard'
import TodayJournal from '../components/TodayJournal'
import { useAsync } from '../hooks/useAsync'
import { addDays, formatLongDate, isIsoDate, isPastDate } from '../utils/dates'
import { RATING_LABELS } from '../components/RatingSelect'

export default function DayPage() {
  const { date } = useParams()
  if (!isIsoDate(date)) {
    return (
      <>
        <h1>Day not found</h1>
        <p>That isn't a valid date.</p>
      </>
    )
  }

  return (
    <>
      <DayNavigation date={date} />
      {/* Keyed so switching days starts from a clean state. */}
      <DayView key={date} date={date} />
    </>
  )
}

/** Links to the previous day and, before today, the next one. */
function DayNavigation({ date }: { date: string }) {
  return (
    <nav>
      <ul>
        <li>
          <Link to={`/day/${addDays(date, -1)}`}>← Previous day</Link>
        </li>
      </ul>
      {isPastDate(date) && (
        <ul>
          <li>
            <Link to={`/day/${addDays(date, 1)}`}>Next day →</Link>
          </li>
        </ul>
      )}
    </nav>
  )
}

function DayView({ date }: { date: string }) {
  const day = useAsync(() => api.getDay(date), [date])
  // Past days are read-only apart from appending notes.
  const readOnly = isPastDate(date)

  async function addAppend(subEntryId: number, content: string) {
    await api.addAppend(subEntryId, content)
    day.reload()
  }

  return (
    <>
      {/* Outside the loading state, so the page has its heading (and focus target) straight away. */}
      <h1>
        {formatLongDate(date)}
        {day.data !== undefined && `: ${ratingText(day.data?.dayRating ?? null)}`}
      </h1>
      <AsyncView state={day}>
        {(detail) =>
          readOnly ? (
            <>
              {/* A past day without an entry looks the same as one with a rating but no entries. */}
              {!detail?.subEntries.length && <p>No entries were written.</p>}
              {detail?.subEntries.map((subEntry) => (
                <SubEntryCard key={subEntry.id} subEntry={subEntry} onAppend={addAppend} />
              ))}
            </>
          ) : (
            <TodayJournal date={date} day={detail} onChange={day.reload} />
          )
        }
      </AsyncView>
    </>
  )
}

function ratingText(rating: number | null): string {
  return rating === null ? 'unrated' : `${rating}/10 (${RATING_LABELS[rating]})`
}
