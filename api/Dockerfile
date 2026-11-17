# Build com o wrapper do Maven e imagem final só com o JRE.
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN ./mvnw -q dependency:go-offline
COPY src src
RUN ./mvnw -q package -DskipTests

FROM eclipse-temurin:21-jre
ENV LANG=C.UTF-8 LC_ALL=C.UTF-8
WORKDIR /app
RUN useradd --system --uid 1001 api && mkdir -p /app/uploads && chown api /app/uploads
COPY --from=build /app/target/api-*.jar app.jar
USER api
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
