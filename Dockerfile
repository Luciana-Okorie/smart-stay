FROM node:24-slim AS build
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY app app
COPY public public
COPY next.config.mjs tsconfig.json next-env.d.ts ./
RUN npm run build

FROM python:3.13-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt "psycopg[binary]>=3.2,<4"
COPY core core
COPY stays stays
COPY manage.py .
COPY --from=build /src/out out
RUN useradd -m velora && chown velora /srv
USER velora
EXPOSE 8000
CMD ["sh","-c","python manage.py migrate && python manage.py seed && python manage.py runserver 0.0.0.0:8000 --noreload"]
