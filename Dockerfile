FROM ruby:4.0-slim-trixie

# Compiler für Gems mit nativem Code
RUN apt-get update && apt-get install -y --no-install-recommends build-essential \
  && rm -rf /var/lib/apt/lists/*

# Gems liegen im Image, die Website wird nach /site eingebunden (siehe README)
WORKDIR /srv/jekyll
COPY Gemfile Gemfile.lock ./
RUN bundle install --jobs 4

EXPOSE 4000 35729

CMD ["bundle", "exec", "jekyll", "serve", "-s", "/site", "-d", "/tmp/_site", "--disable-disk-cache", "--livereload", "--drafts", "--host", "0.0.0.0"]
