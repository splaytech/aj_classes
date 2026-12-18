// Admin → Families: one row per family with every parent and child and their emails, then the
// people who are not in a family. Admins only (the database refuses everyone else).

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useLoaderData } from 'react-router';

import { LoadError, PageHeader, SectionCard } from '@/components/portal';
import { CLOCK, FAMILY_LIST_PAGE, PORTAL_SEO } from '@/constants';
import { familyEmails, searchFamilyList } from '@/lib/family-list';
import { studentYearLabel } from '@/lib/labels';
import { buildPortalMeta } from '@/lib/seo';
import { usePortalAction } from '@/lib/use-portal-action';
import { listFamilies } from '@/services';
import type { FamilyChild, FamilyContact, Household } from '@/services';

const texts = FAMILY_LIST_PAGE;

export function meta() {
  return buildPortalMeta(PORTAL_SEO.adminFamilies);
}

// Access (admin) is checked by the admin layout.
export async function clientLoader() {
  return listFamilies();
}

function Contact({ person, detail }: { person: FamilyContact | FamilyChild; detail?: string }) {
  return (
    <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
      <Typography sx={{ fontWeight: 600 }}>
        {person.name || texts.noName}
        {detail && `${CLOCK.listSeparator}${detail}`}
      </Typography>
      <Typography variant="body2" color="textSecondary">
        {person.email ?? texts.noChildEmail}
      </Typography>
    </Box>
  );
}

function FamilyRow({ family, onCopy }: { family: Household; onCopy: (emails: string[]) => void }) {
  const names = family.parents.map((parent) => parent.name || parent.email);
  return (
    <ListItem disableGutters divider sx={{ display: 'block', py: 2 }}>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr auto' },
          alignItems: 'start',
        }}
      >
        {[
          {
            title: texts.columns.parents,
            people: family.parents.map((parent) => <Contact key={parent.id} person={parent} />),
          },
          {
            title: texts.columns.children,
            people: family.children.map((child) => (
              <Contact key={child.id} person={child} detail={studentYearLabel(child.yearLevel)} />
            )),
          },
        ].map((column) => (
          <Stack key={column.title} spacing={1} sx={{ minWidth: 0 }}>
            <Typography variant="overline" color="textSecondary">
              {column.title}
            </Typography>
            {column.people}
          </Stack>
        ))}
        <Box>
          <Button
            size="small"
            variant="outlined"
            aria-label={texts.copyLabel(names.join(CLOCK.listSeparator))}
            onClick={() => onCopy(familyEmails(family))}
          >
            {texts.copy}
          </Button>
        </Box>
      </Box>
    </ListItem>
  );
}

function Group({
  title,
  people,
  none,
}: {
  title: string;
  people: (FamilyContact | FamilyChild)[];
  none: string;
}) {
  return (
    <SectionCard title={title}>
      {people.length === 0 ? (
        <Typography color="textSecondary">{none}</Typography>
      ) : (
        <List dense disablePadding>
          {people.map((person) => (
            <ListItem key={person.id} disableGutters divider>
              <Contact
                person={person}
                detail={'yearLevel' in person ? studentYearLabel(person.yearLevel) : undefined}
              />
            </ListItem>
          ))}
        </List>
      )}
    </SectionCard>
  );
}

export default function AdminFamiliesPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const action = usePortalAction();
  const [search, setSearch] = useState('');

  if (!loaded.ok) return <LoadError error={loaded.error} />;

  const list = searchFamilyList(loaded.data, search);
  const none = search.trim() ? texts.noMatches : texts.empty;

  async function copy(emails: string[]) {
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      action.announce(texts.copied(emails.length));
    } catch {
      action.announce(texts.copyFailed);
    }
  }

  return (
    <>
      <PageHeader title={texts.heading} intro={texts.intro} />
      <TextField
        size="small"
        label={texts.searchLabel}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        sx={{ mb: 3, maxWidth: 420, width: '100%' }}
      />
      <Box aria-live="polite">
        {action.notice && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {action.notice}
          </Alert>
        )}
      </Box>

      <Stack spacing={4}>
        <SectionCard title={texts.familiesHeading(list.families.length)}>
          {list.families.length === 0 ? (
            <Typography color="textSecondary">{none}</Typography>
          ) : (
            <List disablePadding>
              {list.families.map((family) => (
                <FamilyRow key={family.parents[0]?.id} family={family} onCopy={copy} />
              ))}
            </List>
          )}
        </SectionCard>
        <Group
          title={texts.parentsWithoutChildren(list.parentsWithoutChildren.length)}
          people={list.parentsWithoutChildren}
          none={none}
        />
        <Group
          title={texts.studentsWithoutParents(list.studentsWithoutParents.length)}
          people={list.studentsWithoutParents}
          none={none}
        />
        <Group
          title={texts.otherUsers(list.otherUsers.length)}
          people={list.otherUsers}
          none={none}
        />
      </Stack>
    </>
  );
}
