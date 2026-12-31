import * as React from 'react'
import { Button } from '@linkly/ui/web/button'
import { lieAndToss, TOSS } from '@/stick'
import { copyWith } from '../lib/copy-with'
import { copyForAgents } from '../lib/links'
import { AgentLogos } from './agent-logos'

/** Copies the prompt. Stick lies on top of it, tossing up the agents' logos. */
export function AgentsButton({ token }: { token: string }) {
  const body = React.useRef<SVGSVGElement>(null)
  const arms = React.useRef<SVGPathElement>(null)
  const ball = React.useRef<HTMLSpanElement>(null)
  const stick = React.useRef<ReturnType<typeof lieAndToss>>(null)

  React.useEffect(() => {
    const lying = lieAndToss({ body: body.current!, arms: arms.current!, ball: ball.current! })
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
          <path ref={arms} stroke="currentColor" strokeWidth={11} strokeLinecap="round" />
        </svg>
        <span
          ref={ball}
          style={{
            width: TOSS.ball,
            height: TOSS.ball,
            left: '50%',
            marginLeft: -TOSS.ball / 2,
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
          void copyWith(() => copyForAgents(token), 'Prompt copied')
        }}
      >
        Copy for agents
      </Button>
    </span>
  )
}
