import { cacheExchange, CombinedError, fetchExchange } from '@urql/core';
import { createClient, gql } from 'urql';
import { Card } from '../../features/cards/card';
import { CardsPage, Dependencies, DependencyError } from './dependencies';

const cardFields = gql`
  fragment CardFields on Character {
    id name status species gender image
    origin { name }
    location { name }
    episode { id }
  }
`;

const charactersQuery = gql`
  query CharactersQuery($page: Int!) {
    characters(page: $page) {
      info { count pages }
      results { ...CardFields }
    }
  }
  ${cardFields}
`;

const characterQuery = gql`
  query CharacterQuery($id: ID!) {
    character(id: $id) { ...CardFields }
  }
  ${cardFields}
`;

interface Character {
  id: string;
  name: string;
  status: string;
  species: string;
  gender: string;
  image: string;
  origin: { name: string } | null;
  location: { name: string } | null;
  episode: { id: string }[];
}

function toCard(character: Character): Card {
  if (!character?.id || !character.name || !character.image) {
    throw new DependencyError('Incomplete character data.');
  }
  return new Card(
    character.id,
    character.name,
    character.status || 'Unknown',
    character.species || 'Unknown',
    character.gender || 'Unknown',
    character.origin?.name || 'Unknown',
    character.location?.name || 'Unknown',
    character.episode?.length || 0,
    character.image,
  );
}

// urql can also report HTTP errors and malformed responses as network errors.
function isRetryableRequest(error: CombinedError): boolean {
  const status = error.response?.status;
  if (status != null) return [408, 429, 500, 502, 503, 504].includes(status);
  if (!error.networkError) return false;
  return error.networkError.name !== 'AbortError';
}

function requestError(error: CombinedError): DependencyError {
  const retryable = isRetryableRequest(error);
  return new DependencyError(error.message, { retryable, cause: error });
}

/** Loads the cards from the Rick and Morty API, with GraphQL. */
export class RealDependencies implements Dependencies {
  private readonly client = createClient({
    url: 'https://rickandmortyapi.com/graphql',
    exchanges: [cacheExchange, fetchExchange],
  });

  async loadCards({ page }: { page: number }): Promise<CardsPage> {
    const { data, error } = await this.client.query<{
      characters: { info: { count: number; pages: number }; results: Character[] };
    }>(charactersQuery, { page }).toPromise();
    if (error) throw requestError(error);
    const info = data?.characters?.info;
    if (!info || !Number.isSafeInteger(info.count) || !Number.isSafeInteger(info.pages) ||
        !Array.isArray(data?.characters?.results)) {
      throw new DependencyError('Missing character list or page information.');
    }
    return { cards: data.characters.results.map(toCard), totalCount: info.count, totalPages: info.pages };
  }

  async loadCard(id: string): Promise<Card | null> {
    const { data, error } = await this.client.query<{ character: Character | null }>(
      characterQuery, { id },
    ).toPromise();
    if (error) throw requestError(error);
    if (data?.character === undefined) throw new DependencyError('Missing character field.');
    return data.character === null ? null : toCard(data.character);
  }
}
