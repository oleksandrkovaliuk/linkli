import * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { lieAndBlow, TOSS } from '@/stick'
import { copyPromptAndToast } from '../lib/copy-and-toast'
import { AgentLogos } from './agent-logos'

/** Copies the prompt. Stick lies on top of it, blowing up the agents' logos. */
export function AgentsButton({ token }: { token: string }) {
  const body = React.useRef<SVGSVGElement>(null)
  const lips = React.useRef<SVGPathElement>(null)
  const breath = React.useRef<SVGPathElement>(null)
  const ball = React.useRef<HTMLSpanElement>(null)
  const stick = React.useRef<ReturnType<typeof lieAndBlow>>(null)

  React.useEffect(() => {
    const lying = lieAndBlow({
      body: body.current!,
      lips: lips.current!,
      breath: breath.current!,
      ball: ball.current!,
    })
    stick.current = lying
    return () => lying.destroy()
  }, [])

  const attend = () => stick.current?.attend()
  const leave = () => stick.current?.leave()

  return (
    <span className="relative" data-perched>
      <span
        aria-hidden="true"
        style={{ width: TOSS.size, height: TOSS.size, top: -TOSS.back }}
        className="text-foreground pointer-events-none absolute left-1/2 -translate-x-1/2"
      >
        <svg
          ref={body}
          viewBox="0 0 120 120"
          className="size-full -rotate-90 overflow-visible [--stick-eye:var(--card)]"
        />
        <svg viewBox="0 0 120 120" className="absolute inset-0 size-full overflow-visible">
          <g fill="none" stroke="currentColor" strokeLinecap="round">
            <path ref={lips} strokeWidth={TOSS.lip} />
            <path ref={breath} strokeWidth={3} className="text-muted-foreground" />
          </g>
        </svg>
        <span
          ref={ball}
          style={{
            width: TOSS.ball,
            height: TOSS.ball,
            left: TOSS.mouth - TOSS.ball / 2,
          }}
          className="absolute top-0"
        >
          <AgentLogos />
        </span>
      </span>
      <Button
        onPointerEnter={attend}
        onPointerLeave={leave}
        onFocus={attend}
        onBlur={leave}
        onClick={() => {
          stick.current?.cheer()
          void copyPromptAndToast(token)
        }}
      >
        Copy for agents
      </Button>
    </span>
  )
}
