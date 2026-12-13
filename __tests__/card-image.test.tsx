import { Bdd, Feature } from 'easy-bdd-tool-jest';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { CardImage } from '../src/features/cards/ui/CardImage';

const feature = new Feature('Card portraits');

jest.mock('expo-image', () => ({ Image: jest.requireActual('react-native').Image }));

Bdd(feature)
  .scenario('Retry a portrait without opening its card')
  .given('a portrait fails to load inside a clickable card.')
  .when('the user retries the image.')
  .then('the image remounts without opening the card and the spinner clears on success.')
  .run(async () => {
    const { cards } = await new SimulatedDependencies().loadCards({ page: 1 });
    const card = cards[0];
    await render(<CardImage card={card} height={350} />);
    expect(screen.getByLabelText('Loading image')).toBeTruthy();
    await fireEvent(screen.getByLabelText(card.title), 'error');
    expect(screen.queryByLabelText('Loading image')).toBeNull();
    expect(screen.queryByLabelText(card.title)).toBeNull();

    const stopPropagation = jest.fn();
    await fireEvent.press(screen.getByText('Retry image'), { stopPropagation });
    expect(stopPropagation).toHaveBeenCalled();
    expect(screen.getByLabelText('Loading image')).toBeTruthy();
    await fireEvent(screen.getByLabelText(card.title), 'load');
    expect(screen.queryByLabelText('Loading image')).toBeNull();
    expect(screen.queryByText('Retry image')).toBeNull();
  });

Bdd(feature)
  .scenario('Reset the image error when the character changes')
  .given('a failed portrait.')
  .when('the same view receives another character.')
  .then('the new image starts loading without the previous error.')
  .run(async () => {
    const { cards } = await new SimulatedDependencies().loadCards({ page: 1 });
    const view = await render(<CardImage card={cards[0]} height={330} />);
    await fireEvent(screen.getByLabelText(cards[0].title), 'error');
    expect(screen.getByText('Image unavailable')).toBeTruthy();
    await view.rerender(<CardImage card={cards[1]} height={330} />);
    expect(screen.queryByText('Image unavailable')).toBeNull();
    expect(screen.getByLabelText(cards[1].title)).toBeTruthy();
  });
