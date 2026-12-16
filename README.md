# SeatFlow

A backend-focused event ticket booking and seat reservation
platform built with Node.js, TypeScript, Express and PostgreSQL.

## Overview

SeatFlow aims to provide a reliable ticket booking system
that handles concurrent seat reservations while preventing:

- Double booking
- Inventory overselling
- Duplicate requests
- Expired or abandoned reservations

## Tech Stack

- Node.js
- TypeScript
- Express.js
- PostgreSQL
- Redis
- Kafka / Redpanda
- Docker
- Vitest
- GitHub Actions

## Architecture

The project is being developed incrementally,
starting with a modular monolithic backend.

## Current Progress

- [x] Project initialization
- [x] TypeScript configuration
- [x] Express server setup
- [x] Health check endpoint
- [ ] PostgreSQL integration
- [ ] Event management APIs
- [ ] Seat reservation system
- [ ] Concurrency control
- [ ] Idempotency
- [ ] Payment simulation
- [ ] Redis integration
- [ ] Kafka integration
- [ ] Automated testing
- [ ] Docker deployment

## Running Locally

```bash
npm install
npm run dev