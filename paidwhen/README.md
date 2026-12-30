# Paid When

A LangGraph agent for late vendor payments, by Sara Abia.

**Live:** https://saraabia.com/paidwhen/

Each late payment is its own case. The agent finds the cause, acts within limits set in code, asks a person before any money moves, sleeps until something changes and closes the case only when the bank confirms.

## What is real and what is not

- Real: the agent, its limits and its tests, which run in the browser on the Tests tab.
- Not real: the payments, the people and the week. Nothing is sent to anyone.
- Independent project, not affiliated with Ramp.

## Files

- `src/graph.js` the LangGraph graph
- `src/engine.js` the payment rules and limits
- `src/world.js` the simulated week
- `src/tests-graph.js`, `src/tests-rules.js` the tests
- `vendor/langgraph.js` LangGraph bundled for the browser (MIT)
