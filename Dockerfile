FROM nginx:1.27-alpine

ENV PORT=8080

COPY infra/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY *.html robots.txt sitemap.xml llms.txt /usr/share/nginx/html/
COPY assets /usr/share/nginx/html/assets

EXPOSE 8080
