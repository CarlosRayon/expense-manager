interface AmountTableProps {
  title: string
  headers: string[]
  /** The first cell of each row is its name. */
  rows: string[][]
}

/** A chart in numbers. It scrolls sideways when it does not fit. */
export default function AmountTable({
  title,
  headers,
  rows,
}: AmountTableProps) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table
        aria-label={title}
        className="w-full text-sm whitespace-nowrap tabular-nums"
      >
        <thead className="text-muted">
          <tr>
            {headers.map((header, index) => (
              <th
                key={header}
                scope="col"
                className={`py-2 font-medium ${index === 0 ? 'text-left' : 'pl-4 text-right'}`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-line divide-y">
          {rows.map(([name, ...cells]) => (
            <tr key={name}>
              <th
                scope="row"
                className="bg-surface sticky left-0 py-2.5 text-left font-medium"
              >
                {name}
              </th>
              {cells.map((cell, index) => (
                <td key={headers[index + 1]} className="py-2.5 pl-4 text-right">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
