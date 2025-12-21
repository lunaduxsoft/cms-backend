import {
  DBFields,
  RulesOperator,
} from 'src/constants/enums/rule-conditions.enums';

export interface RulesInterface {
  sequence_id: number;
  field: DBFields;
  operator: RulesOperator;
  values: string[];
}
