import { Button } from '@gouvfr-lasuite/cunningham-react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import styled, { css } from 'styled-components';

import { Box, Icon, Text } from '@/components';
import { useConfig } from '@/core';
import { useCunninghamTheme } from '@/cunningham';
import { ProConnectButton, gotoLogin } from '@/features/auth';
import { MOBILE_BREAKPOINT } from '@/stores';

import banner from '../assets/banner.webp';

import { HEADER_HEIGHT, HEADER_HEIGHT_MOBILE } from './HomeHeader';

/**
 * The banner is the LCP surface of the entry page and is pre-rendered in the
 * static HTML export, so its responsive behavior is CSS-driven (media
 * queries) rather than JS-driven: the pre-rendered paint must match the
 * hydrated layout on every viewport to avoid layout shifts.
 */
const BannerImage = styled(Image)`
  width: auto;
  max-width: 100%;
  height: fit-content;
  overflow: auto;
  max-height: 100%;

  @media (max-width: ${MOBILE_BREAKPOINT}px) {
    display: none;
  }
`;

export default function HomeBanner() {
  const { t } = useTranslation();
  const { spacingsTokens } = useCunninghamTheme();
  const { data: config } = useConfig();
  const withProConnect = config?.theme_customization?.home?.['with-proconnect'];
  const icon = config?.theme_customization?.home?.['icon-banner'];

  return (
    <Box
      $maxWidth="78rem"
      $width="100%"
      $justify="space-around"
      $align="center"
      $height="100vh"
      $position="relative"
      $css={css`
        margin-top: -${HEADER_HEIGHT}px;

        @media (max-width: 560px) {
          margin-top: -${HEADER_HEIGHT_MOBILE}px;
        }
      `}
      className="--docs--home-banner"
    >
      <Box
        $width="100%"
        $justify="center"
        $align="center"
        $position="relative"
        $gap="1rem"
        $overflow="auto"
        $css={css`
          flex-basis: 70%;
          flex-direction: row;

          @media (max-width: ${MOBILE_BREAKPOINT}px) {
            flex-direction: column;
          }
        `}
      >
        <Box
          $justify="center"
          $align="center"
          $gap={spacingsTokens['sm']}
          $css={css`
            width: 50%;

            @media (max-width: ${MOBILE_BREAKPOINT}px) {
              width: 100%;
            }
          `}
        >
          {icon?.src && (
            <Image
              data-testid="header-icon-docs"
              width={0}
              height={0}
              style={{
                width: '64px',
                height: 'auto',
              }}
              priority
              {...icon}
            />
          )}
          <Text
            as="h2"
            $weight="bold"
            $textAlign="center"
            $margin="none"
            $css={css`
              font-size: var(--c--globals--font--sizes--xs-alt);
              line-height: 56px;

              @media (max-width: ${MOBILE_BREAKPOINT}px) {
                font-size: 2.3rem;
                line-height: 45px;
              }
            `}
          >
            {t('Collaborative writing, Simplified.')}
          </Text>
          <Text
            $size="lg"
            $textAlign="center"
            $margin={{ bottom: 'small' }}
            $variation="secondary"
          >
            {t(
              'Collaborate and write in real time, without layout constraints.',
            )}
          </Text>
          {withProConnect ? (
            <ProConnectButton />
          ) : (
            <Button
              onClick={() => gotoLogin()}
              icon={<Icon iconName="bolt" $color="white" />}
            >
              {t('Start Writing')}
            </Button>
          )}
        </Box>
        {/* Lazy and not `priority`: eager loading (or a preload hint) for
            this side visual would compete with the render-blocking CSS and
            the heading's webfont for first-paint bandwidth, and on small
            viewports it is not displayed at all. */}
        <BannerImage src={banner} alt={t('Banner image')} loading="lazy" />
      </Box>
      <Box $css="bottom: 3rem" $position="absolute">
        <Button
          color="brand"
          variant="secondary"
          icon={<Icon $color="inherit" iconName="expand_more" />}
          onClick={(e) => {
            e.preventDefault();
            document
              .querySelector('#docs-app-info')
              ?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          {t('Show more')}
        </Button>
      </Box>
    </Box>
  );
}
